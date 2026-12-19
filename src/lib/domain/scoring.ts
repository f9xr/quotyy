/**
 * Weighted ranking (PRD 10.2) and the comparison-level anomaly check.
 *
 * Each criterion is normalised to 0-100 within the comparison, then weighted.
 * The cheapest quote and the best-value quote are reported separately, always.
 */
import { computeLandedCost, daysBetween, detectFlags, formatMoney } from './cost';
import { FX_RATES, type FxTable } from './fx';
import { latestVersions } from './versions';
import type {
  BuyingRequest,
  Comparison,
  CriteriaWeights,
  CriterionScore,
  Quote,
  QuoteFlag,
  RankedQuote,
} from './types';
import { DEFAULT_WEIGHTS } from './types';

/** Assumptions a user can apply without editing the quotes (PRD FR-6.7). */
export type CompareOptions = {
  /** Report every landed total in this currency. Defaults to the request currency. */
  baseCurrency?: string;
  /** "What if I bought N times as much?" Linear pricing is assumed. */
  quantityMultiplier?: number;
  /** Quotes the user has taken out of the running. */
  excludeQuoteIds?: string[];
  fx?: FxTable;
};

const CRITERIA_LABELS: Record<keyof CriteriaWeights, string> = {
  cost: 'Landed total cost',
  leadTime: 'Lead time vs. required-by date',
  paymentTerms: 'Payment terms',
  warranty: 'Warranty and support',
  history: 'Vendor history',
};

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

/** Marker for "this criterion has no data yet", used to keep it out of the narrative. */
const NO_HISTORY_DETAIL = 'No vendor history recorded yet';

/** Credit days stated in a payment-terms string. 0 means payment on order. */
export function creditDays(paymentTerms: string | null): number | null {
  if (!paymentTerms) return null;
  const text = paymentTerms.toLowerCase();
  if (/advance|prepaid|upfront|up front|on order|before delivery|cod/.test(text)) return 0;
  const days = text.match(/(\d{1,3})\s*(?:days?|d)\b/);
  if (days) return Number(days[1]);
  const net = text.match(/net\s*(\d{1,3})/);
  if (net) return Number(net[1]);
  if (/30 days|month/.test(text)) return 30;
  return null;
}

/** Warranty length in months, from free text. */
export function warrantyMonths(warranty: string | null): number | null {
  if (!warranty) return null;
  const text = warranty.toLowerCase();
  const years = text.match(/(\d{1,2})\s*(?:year|yr|years)/);
  if (years) return Number(years[1]) * 12;
  const months = text.match(/(\d{1,2})\s*(?:month|months|mo)\b/);
  if (months) return Number(months[1]);
  if (/reprint|replace|guarantee/.test(text)) return 6;
  return null;
}

function leadTimeScore(
  quote: Quote,
  request: BuyingRequest
): { score: number; detail: string } {
  if (quote.leadTimeDays === null) {
    return { score: 40, detail: 'Lead time not stated' };
  }

  if (!request.requiredBy) {
    // No date to measure against: reward shorter lead times relative to 30 days.
    const score = clamp(100 - (quote.leadTimeDays / 30) * 100);
    return { score, detail: `${quote.leadTimeDays} days, no required-by date set` };
  }

  const today = new Date().toISOString().slice(0, 10);
  const allowed = daysBetween(today, request.requiredBy);
  const late = quote.leadTimeDays - allowed;

  if (late <= 0) {
    return {
      score: 100,
      detail: `${quote.leadTimeDays} days, meets ${request.requiredBy}`,
    };
  }

  // Five points per late day, floored at zero.
  return {
    score: clamp(100 - late * 5),
    detail: `${quote.leadTimeDays} days, ${late} day${late === 1 ? '' : 's'} late for ${request.requiredBy}`,
  };
}

function paymentScore(quote: Quote): { score: number; detail: string } {
  const days = creditDays(quote.paymentTerms);
  if (days === null) return { score: 50, detail: 'Payment terms not stated' };
  if (days === 0) return { score: 20, detail: quote.paymentTerms ?? 'Payment on order' };
  // 30-day credit is the common baseline; 45 days or more earns full marks.
  const score = clamp((days / 45) * 100, 20, 100);
  return { score, detail: quote.paymentTerms ?? `${days} days credit` };
}

function warrantyScore(quote: Quote): { score: number; detail: string } {
  const months = warrantyMonths(quote.warranty);
  if (months === null) return { score: 30, detail: 'Warranty not stated' };
  // 12 months is a normal trade warranty, 18+ is generous: full marks at 18.
  return {
    score: clamp((months / 18) * 100, 10, 100),
    detail: quote.warranty ?? `${months} months`,
  };
}

/** Median of a numeric list (0 when empty). */
function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

/**
 * Build the full comparison for a request.
 *
 * Expired quotes and quotes that omit requested items are kept in the output but
 * marked `excluded`, so they are visible without being able to win by omission
 * (PRD 10.3).
 */
export function compareQuotes(
  request: BuyingRequest,
  quotes: Quote[],
  weights: CriteriaWeights = DEFAULT_WEIGHTS,
  options: CompareOptions = {}
): Comparison {
  const baseCurrency = options.baseCurrency ?? request.currency;
  const fx = options.fx ?? FX_RATES;
  const quantityMultiplier = options.quantityMultiplier ?? 1;
  const excludedByUser = new Set(options.excludeQuoteIds ?? []);

  // Only the newest version of each vendor competes. Older revisions stay in the
  // record for reference but must never be ranked alongside their successor: that
  // would put one supplier in the table twice.
  const live = latestVersions(quotes);

  const usable = live.filter((quote) => quote.status !== 'declined');

  let landedById = new Map(
    usable.map((quote) => [
      quote.id,
      computeLandedCost(quote, { baseCurrency, fx, quantityMultiplier }),
    ])
  );


  // Outliers need the whole set: flag anything under 40% of the median total.
  const totals = [...landedById.values()].map((cost) => cost.total).filter((n) => n > 0);
  const typical = median(totals);
  const withOutliers: { quote: Quote; flags: QuoteFlag[] }[] = usable.map((quote) => {
    const flags = detectFlags(
      quote,
      request.items.map((item) => item.id)
    );
    const total = landedById.get(quote.id)?.total ?? 0;
    if (typical > 0 && total > 0 && total < typical * 0.4) {
      flags.push({
        type: 'outlier',
        severity: 'info',
        message: 'Total is far below the other quotes. Check the scope before treating it as cheaper.',
      });
    }
    return { quote, flags };
  });

  const cheapest = [...usable]
    .filter((quote) => (landedById.get(quote.id)?.total ?? Infinity) > 0)
    .sort((a, b) => (landedById.get(a.id)?.total ?? 0) - (landedById.get(b.id)?.total ?? 0))[0];
  const lowestTotal = cheapest ? (landedById.get(cheapest.id)?.total ?? 0) : 0;

  const ranked: RankedQuote[] = withOutliers.map(({ quote, flags }) => {
    const landed = landedById.get(quote.id)!;

    const expired = flags.some((flag) => flag.type === 'expired');
    const incomplete = flags.some((flag) => flag.type === 'incomplete');
    const removedByUser = excludedByUser.has(quote.id);

    // A quote with no priced lines has a total of zero, and zero wins every price
    // comparison. It cannot be awarded: it is a record to finish, not an offer.
    const unpriced = landed.itemsTotal <= 0 || landed.total <= 0;

    const excluded = expired || incomplete || removedByUser || unpriced;
    const excludeReason = removedByUser
      ? 'Excluded in what-if mode'
      : expired
        ? 'Expired quote'
        : unpriced
          ? 'No prices on this quote yet'
          : incomplete
            ? 'Omitted requested items, so the total is not comparable'
            : undefined;

    const costScore =
      lowestTotal > 0 && landed.total > 0
        ? clamp((lowestTotal / landed.total) * 100)
        : 0;

    const lead = leadTimeScore(quote, request);
    const payment = paymentScore(quote);
    const warranty = warrantyScore(quote);

    const criteria: CriterionScore[] = [
      {
        key: 'cost',
        label: CRITERIA_LABELS.cost,
        score: costScore,
        weight: weights.cost,
        detail: `Landed total ${formatMoney(landed.total, landed.currency)}${
          landed.converted
            ? ` (converted from ${landed.originalCurrency} at ${landed.rate}, ${landed.fxAsOf})`
            : ''
        }${landed.incomplete ? ` (incomplete: ${landed.missing.join(', ')})` : ''}`,
      },
      {
        key: 'leadTime',
        label: CRITERIA_LABELS.leadTime,
        score: lead.score,
        weight: weights.leadTime,
        detail: lead.detail,
      },
      {
        key: 'paymentTerms',
        label: CRITERIA_LABELS.paymentTerms,
        score: payment.score,
        weight: weights.paymentTerms,
        detail: payment.detail,
      },
      {
        key: 'warranty',
        label: CRITERIA_LABELS.warranty,
        score: warranty.score,
        weight: weights.warranty,
        detail: warranty.detail,
      },
      {
        key: 'history',
        label: CRITERIA_LABELS.history,
        score: 50, // No history data yet: neutral, never silently rewarding anyone.
        weight: weights.history,
        detail: NO_HISTORY_DETAIL,
      },
    ];

    const weightSum = criteria.reduce((sum, criterion) => sum + criterion.weight, 0) || 1;
    const totalScore = excluded
      ? 0
      : criteria.reduce((sum, criterion) => sum + (criterion.score * criterion.weight) / weightSum, 0);

    return {
      quoteId: quote.id,
      vendorName: quote.vendorName,
      landed,
      totalScore: Math.round(totalScore * 10) / 10,
      criteria,
      excluded,
      excludeReason,
    };
  });

  const eligible = ranked.filter((entry) => !entry.excluded);
  const bestValue = [...eligible].sort((a, b) => b.totalScore - a.totalScore)[0];

  // "Cheapest" must mean cheapest **that can actually be awarded**: an expired or
  // incomplete quote cannot win, so it cannot wear the badge either.
  const cheapestEligible = [...eligible]
    .filter((entry) => entry.landed.total > 0)
    .sort((a, b) => a.landed.total - b.landed.total)[0];

  const convertedCurrencies = [
    ...new Map(
      [...landedById.values()]
        .filter((cost) => cost.converted)
        .map((cost) => [
          cost.originalCurrency ?? '',
          {
            from: cost.originalCurrency ?? '',
            rate: cost.rate ?? 1,
            asOf: cost.fxAsOf ?? fx.asOf,
          },
        ])
    ).values(),
  ];

  return {
    requestId: request.id,
    baseCurrency,
    weights,
    whatIf: {
      quantityMultiplier,
      excludedQuoteIds: [...excludedByUser],
    },
    convertedCurrencies,
    ranked: [...ranked].sort((a, b) => {
      if (a.excluded !== b.excluded) return a.excluded ? 1 : -1;
      return b.totalScore - a.totalScore;
    }),
    cheapestQuoteId: cheapestEligible?.quoteId ?? null,
    bestValueQuoteId: bestValue?.quoteId ?? null,
    generatedAt: new Date().toISOString(),
  };
}

/** Plain-language reasoning built only from structured comparison values (FR-6.5). */
export function explainComparison(comparison: Comparison, quotes: Quote[]): string[] {
  const lines: string[] = [];

  const best = comparison.ranked.find((entry) => entry.quoteId === comparison.bestValueQuoteId);
  const cheapest = comparison.ranked.find((entry) => entry.quoteId === comparison.cheapestQuoteId);

  if (!best) {
    lines.push(
      'No quote can be ranked yet. Every quote in this request is either expired or missing requested items.'
    );
    return lines;
  }

  lines.push(
    `${best.vendorName} scores highest at ${best.totalScore} with a landed total of ${formatMoney(best.landed.total, best.landed.currency)}.`
  );

  if (cheapest && cheapest.quoteId !== best.quoteId) {
    const gap = best.landed.total - cheapest.landed.total;
    const gapText =
      gap > 0.5
        ? `${formatMoney(gap, cheapest.landed.currency)} below ${best.vendorName}`
        : 'level with the best-value option';
    lines.push(
      `${cheapest.vendorName} has the lowest landed total at ${formatMoney(cheapest.landed.total, cheapest.landed.currency)}, ${gapText}, but scores lower overall.`
    );
  } else if (cheapest && cheapest.quoteId === best.quoteId) {
    lines.push(
      `${best.vendorName} is also the cheapest option on landed total, so price and value agree here.`
    );
  }

  // A criterion with no data behind it (vendor history today) is neutral by
  // definition: saying "watch vendor history" when nobody has any is noise, not
  // analysis.
  const withData = best.criteria.filter(
    (criterion) => criterion.weight > 0 && criterion.detail !== NO_HISTORY_DETAIL
  );

  const strongest = [...withData].sort((a, b) => b.score - a.score)[0];
  if (strongest && strongest.score >= 80) {
    lines.push(`Its strongest criterion is ${strongest.label.toLowerCase()}: ${strongest.detail}.`);
  }

  const weakest = [...withData].sort((a, b) => a.score - b.score)[0];
  if (weakest && weakest.score < 60) {
    lines.push(`Watch ${weakest.label.toLowerCase()}: ${weakest.detail}.`);
  }

  // Only the live quotes: a risk that belonged to a superseded revision should not
  // be presented as an open risk of the current one.
  const risks = latestVersions(quotes).flatMap((quote) =>
    quote.flags
      .filter((flag) => flag.severity !== 'info')
      .map((flag) => `${quote.vendorName}: ${flag.message}`)
  );
  if (risks.length > 0) {
    lines.push(`Open risks: ${risks.join(' ')}`);
  }

  const excluded = comparison.ranked.filter((entry) => entry.excluded);
  if (excluded.length > 0) {
    lines.push(
      `Excluded from the ranking: ${excluded
        .map((entry) => `${entry.vendorName} (${entry.excludeReason?.toLowerCase()})`)
        .join(', ')}.`
    );
  }

  return lines;
}
