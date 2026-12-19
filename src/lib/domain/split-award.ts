/**
 * Split award (PRD FR-6.8): what would it cost to give each line item to the
 * vendor who prices that item best, instead of giving everything to one vendor?
 *
 * Only eligible quotes count — an expired or incomplete quote cannot win a line,
 * for the same reason it cannot win the whole comparison. Freight is not
 * modelled per vendor here, so the split total is a floor: the UI says so
 * instead of implying a saving the maths cannot support.
 */
import { computeLandedCost } from './cost';
import type {
  BuyingRequest,
  Comparison,
  Quote,
  SplitAward,
  SplitAwardLine,
} from './types';

const round = (value: number) => Math.round(value * 100) / 100;

/** Price of one line, converted to the comparison currency. */
function lineAmount(line: Quote['lines'][number], quote: Quote, currency: string): number | null {
  const raw =
    line.lineTotal ??
    (line.quantity !== null && line.unitPrice !== null
      ? line.quantity * line.unitPrice
      : null);
  if (raw === null) return null;

  // Convert through the same engine the comparison uses, so the split total and
  // the landed totals can never disagree about a rate.
  const converted = computeLandedCost(
    { ...quote, lines: [line], taxes: [], shipping: 0, discounts: 0 },
    { baseCurrency: currency }
  ).total;

  return round(converted);
}

export function splitAward(
  request: BuyingRequest,
  quotes: Quote[],
  comparison: Comparison
): SplitAward | null {
  const currency = comparison.baseCurrency;
  const eligible = comparison.ranked.filter((entry) => !entry.excluded);
  if (eligible.length === 0) return null;

  const byId = new Map(quotes.map((quote) => [quote.id, quote]));
  const lines: SplitAwardLine[] = [];
  const uncovered: SplitAward['uncovered'] = [];

  for (const item of request.items) {
    let best: SplitAwardLine | null = null;

    for (const entry of eligible) {
      const quote = byId.get(entry.quoteId);
      if (!quote) continue;

      for (const line of quote.lines) {
        if (line.requestItemId !== item.id) continue;
        const amount = lineAmount(line, quote, currency);
        if (amount === null) continue;

        if (!best || amount < best.amount) {
          best = {
            requestItemId: item.id,
            description: item.description,
            quantity: item.quantity,
            unit: item.unit,
            quoteId: quote.id,
            vendorName: quote.vendorName,
            amount,
            currency,
          };
        }
      }
    }

    if (best) lines.push(best);
    else {
      uncovered.push({
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
      });
    }
  }

  const combinedTotal = round(lines.reduce((sum, line) => sum + line.amount, 0));

  // The cheapest single vendor that covers every requested item, if one exists.
  //
  // The comparison is on **item subtotals only**, because a split award cannot
  // honestly be compared against a landed total: each vendor charges its own
  // freight, and one shipment is not the same as three. Comparing the two bases
  // would manufacture a saving out of tax and delivery. The UI labels this.
  const singleVendor = eligible
    .map((entry) => {
      const quote = byId.get(entry.quoteId);
      if (!quote) return null;
      const matched = new Set(quote.lines.map((line) => line.requestItemId).filter(Boolean));
      const complete = request.items.every((item) => matched.has(item.id));
      return complete
        ? {
            quoteId: quote.id,
            vendorName: quote.vendorName,
            total: entry.landed.itemsTotal,
          }
        : null;
    })
    .filter((value): value is NonNullable<typeof value> => value !== null)
    .sort((a, b) => a.total - b.total)[0];

  return {
    lines,
    combinedTotal,
    currency,
    basis: 'items',
    bestSingleVendor: singleVendor ?? null,
    delta: singleVendor ? round(combinedTotal - singleVendor.total) : null,
    uncovered,
    vendorCount: new Set(lines.map((line) => line.vendorName)).size,
  };
}
