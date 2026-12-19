/**
 * Quote version handling (PRD FR-4.6).
 *
 * A vendor who re-quotes creates a new version; every earlier version stays in
 * the record. That history belongs on the request screen, not in the comparison:
 * counting both versions of the same vendor would double-count one supplier and
 * let it "win" against itself.
 */
import type { Quote } from './types';

/** Stable identity for a vendor across versions (there is no vendorId link yet). */
export function vendorKey(quote: Quote): string {
  const name = quote.vendorName.trim().toLowerCase();
  return name.length > 0 ? name : quote.id;
}

/**
 * The newest version of each vendor's quote. Ties break on createdAt, so the
 * result is deterministic even if two records share a version number.
 */
export function latestVersions(quotes: Quote[]): Quote[] {
  const best = new Map<string, Quote>();

  for (const quote of quotes) {
    const key = vendorKey(quote);
    const current = best.get(key);
    if (!current) {
      best.set(key, quote);
      continue;
    }

    const newer =
      quote.version > current.version ||
      (quote.version === current.version && quote.createdAt > current.createdAt);
    if (newer) best.set(key, quote);
  }

  return [...best.values()];
}

/** Every earlier version of the vendors represented in `quotes`. */
export function supersededQuotes(all: Quote[], keep: Quote[]): Quote[] {
  const keepIds = new Set(keep.map((quote) => quote.id));
  return all.filter((quote) => !keepIds.has(quote.id));
}
