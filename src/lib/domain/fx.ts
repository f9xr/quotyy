/**
 * Currency conversion (PRD 10.1, FR-5.3, 13.6 multi-currency).
 *
 * Rates are a static, dated table, not a live feed. The date is part of the data
 * so a comparison can state exactly which rate it used — a number without its
 * rate date is not defensible in a review. Swapping in a live feed later means
 * replacing `FX_RATES` and passing the fetch date through; nothing else changes.
 */

export type CurrencyCode = string;

export type FxTable = {
  /** The date these rates are stated for (ISO). */
  asOf: string;
  /** Units of each currency per 1 INR. */
  rates: Record<CurrencyCode, number>;
};

/**
 * Indicative mid-market rates, rounded. Replace before relying on this for real
 * decisions, or pass `settings.fxAsOf`/`settings.fxRates` overrides.
 */
export const FX_RATES: FxTable = {
  asOf: '2026-12-13',
  rates: {
    INR: 1,
    USD: 0.012, // 1 INR ≈ 0.012 USD (≈ ₹83.3 per USD)
    EUR: 0.011, // ≈ ₹90.9 per EUR
    GBP: 0.0094, // ≈ ₹106.4 per GBP
    AED: 0.0441, // ≈ ₹22.7 per AED
    SGD: 0.0161, // ≈ ₹62.1 per SGD
    AUD: 0.0181, // ≈ ₹55.2 per AUD
    CAD: 0.0165, // ≈ ₹60.6 per CAD
    JPY: 1.82, // ≈ ₹0.55 per JPY
    CNY: 0.0865, // ≈ ₹11.6 per CNY
    BDT: 1.43, // ≈ ₹0.70 per BDT
    LKR: 3.7, // ≈ ₹0.27 per LKR
  },
};

export const SUPPORTED_CURRENCIES = Object.keys(FX_RATES.rates);

/** Convert an amount between currencies through the INR base. Null when unknown. */
export function convert(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  table: FxTable = FX_RATES
): number | null {
  if (from === to) return amount;

  const fromRate = table.rates[from];
  const toRate = table.rates[to];
  if (!fromRate || !toRate) return null;

  // to = amount / fromRate (in INR) * toRate
  return (amount / fromRate) * toRate;
}

/** The multiplier used when displaying `from` amounts in `to`. */
export function rateBetween(
  from: CurrencyCode,
  to: CurrencyCode,
  table: FxTable = FX_RATES
): number | null {
  const converted = convert(1, from, to, table);
  return converted === null ? null : converted;
}

/** True when every quote already shares the base currency. */
export function needsConversion(currencies: CurrencyCode[], base: CurrencyCode): boolean {
  return currencies.some((currency) => currency !== base);
}
