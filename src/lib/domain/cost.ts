/**
 * Landed total cost (PRD 10.1) and the anomaly checks from FR-5.8.
 *
 * Every number here is produced by plain code. The model never contributes a
 * total to these functions; it only supplies the fields it read.
 */
import { FX_RATES, rateBetween, type FxTable } from './fx';
import type { LandedCost, Quote, QuoteFlag } from './types';

const round = (value: number) => Math.round(value * 100) / 100;

export type LandedCostOptions = {
  /** Currency to report in. Defaults to the quote's own currency. */
  baseCurrency?: string;
  /** Rates to use when converting. Defaults to the bundled dated table. */
  fx?: FxTable;
  /**
   * What-if multiplier applied to quantities (PRD FR-6.7). Vendor pricing is
   * assumed linear, freight is assumed fixed and tax follows the item subtotal
   * when it is stated as a rate: that is an assumption, and the comparison says
   * so rather than presenting it as a quote.
   */
  quantityMultiplier?: number;
};

/**
 * Landed Total = Σ(qty × unit price) + taxes + shipping + fees − discounts
 *
 * Tax handling: when a tax line has an explicit amount we use it. When it only
 * has a rate we compute it from the item subtotal and mark the total as
 * computed rather than quoted.
 *
 * When a base currency is given and the quote is in another currency, every
 * component is converted at the stated rate so mixed-currency comparisons work
 * (FR-5.3). The original currency and the rate are reported back with the
 * result, because a converted number without its rate is not defensible.
 */
export function computeLandedCost(
  quote: Quote,
  options: LandedCostOptions = {}
): LandedCost {
  const missing: string[] = [];

  let itemsTotal = 0;
  let linesMissingPrice = 0;

  for (const line of quote.lines) {
    const lineTotal =
      line.lineTotal ??
      (line.quantity !== null && line.unitPrice !== null
        ? line.quantity * line.unitPrice
        : null);

    if (lineTotal === null) {
      linesMissingPrice += 1;
      continue;
    }
    itemsTotal += lineTotal;
  }

  if (linesMissingPrice > 0) {
    missing.push(
      `${linesMissingPrice} line item${linesMissingPrice === 1 ? '' : 's'} without a price`
    );
  }
  if (quote.lines.length === 0) {
    missing.push('no line items');
  }

  let taxesTotal = 0;
  for (const tax of quote.taxes) {
    if (tax.amount !== null) {
      taxesTotal += tax.amount;
    } else if (tax.rate !== null) {
      taxesTotal += itemsTotal * tax.rate;
    } else {
      missing.push(`tax "${tax.name}" without a rate or amount`);
    }
  }

  if (quote.taxes.length === 0) {
    missing.push('tax');
  }

  const multiplier = options.quantityMultiplier ?? 1;

  if (multiplier !== 1 && quote.lines.length > 0) {
    // Scale items and anything that scales with them; freight does not scale.
    itemsTotal *= multiplier;
    taxesTotal = 0;
    for (const tax of quote.taxes) {
      if (tax.rate !== null) taxesTotal += itemsTotal * tax.rate;
      else if (tax.amount !== null) taxesTotal += tax.amount * multiplier;
    }
  }

  const shipping = quote.shipping ?? 0;
  if (quote.shipping === null) {
    missing.push('shipping or delivery cost');
  }

  const discounts = (quote.discounts ?? 0) * multiplier;
  const rawTotal = itemsTotal + taxesTotal + shipping - discounts;

  const base = options.baseCurrency ?? quote.currency;
  const fx = options.fx ?? FX_RATES;
  const rate = rateBetween(quote.currency, base, fx);

  if (rate === null) {
    missing.push(`exchange rate from ${quote.currency} to ${base}`);
  }

  const factor = rate ?? 1;
  const converted = quote.currency !== base;

  return {
    currency: base,
    originalCurrency: quote.currency,
    converted,
    rate: converted ? round(factor * 1_000) / 1_000 : undefined,
    fxAsOf: converted ? fx.asOf : undefined,
    itemsTotal: round(itemsTotal * factor),
    taxesTotal: round(taxesTotal * factor),
    shipping: round(shipping * factor),
    discounts: round(discounts * factor),
    total: round(rawTotal * factor),
    incomplete: missing.length > 0,
    missing,
  };
}

/** Days between two ISO dates, positive when `to` is later. */
export function daysBetween(from: string, to: string): number {
  const start = new Date(`${from}T00:00:00Z`).getTime();
  const end = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function isExpired(quote: Quote, today = new Date()): boolean {
  if (!quote.validUntil) return false;
  const todayIso = today.toISOString().slice(0, 10);
  return quote.validUntil < todayIso;
}

/**
 * Anomaly detection (FR-5.8): arithmetic mismatches, expiry, missing tax or
 * shipping, unmatched items and low confidence. Outlier prices need the whole
 * comparison, so they are added in scoring.ts.
 */
export function detectFlags(
  quote: Quote,
  requestItemIds: string[],
  today = new Date()
): QuoteFlag[] {
  const flags: QuoteFlag[] = [];
  const landed = computeLandedCost(quote, { baseCurrency: quote.currency });

  if (quote.statedTotal !== null && Math.abs(quote.statedTotal - landed.total) > 1) {
    flags.push({
      type: 'arithmetic',
      severity: 'warn',
      message: `Stated total ${formatMoney(quote.statedTotal, quote.currency)} differs from the recomputed ${formatMoney(landed.total, quote.currency)}.`,
    });
  }

  if (isExpired(quote, today)) {
    flags.push({
      type: 'expired',
      severity: 'error',
      message: `This quote expired on ${quote.validUntil}.`,
    });
  }

  if (quote.taxes.length === 0) {
    flags.push({
      type: 'missing-tax',
      severity: 'warn',
      message: 'No tax line found. Confirm whether tax is included in the unit price.',
    });
  }

  if (quote.shipping === null) {
    flags.push({
      type: 'missing-shipping',
      severity: 'warn',
      message: 'No delivery or shipping cost stated.',
    });
  }

  const matched = new Set(quote.lines.map((line) => line.requestItemId).filter(Boolean));
  const unmatchedRequested = requestItemIds.filter((id) => !matched.has(id));
  if (unmatchedRequested.length > 0) {
    flags.push({
      type: 'incomplete',
      severity: 'warn',
      message: `${unmatchedRequested.length} requested item${unmatchedRequested.length === 1 ? '' : 's'} not quoted.`,
    });
  }

  const unmappedLines = quote.lines.filter((line) => line.requestItemId === null).length;
  if (unmappedLines > 0 && quote.lines.length > 0) {
    flags.push({
      type: 'unmatched-item',
      severity: 'info',
      message: `${unmappedLines} vendor line${unmappedLines === 1 ? '' : 's'} not linked to a requested item.`,
    });
  }

  if (quote.confidence < 0.7) {
    flags.push({
      type: 'low-confidence',
      severity: 'warn',
      message: `Overall extraction confidence is ${Math.round(quote.confidence * 100)}%. Review the fields before ranking this quote.`,
    });
  }

  return flags;
}

const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number, currency: string): string {
  let formatter = currencyFormatters.get(currency);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
      });
    } catch {
      formatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
    }
    currencyFormatters.set(currency, formatter);
  }
  return formatter.format(amount);
}
