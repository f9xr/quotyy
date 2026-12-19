/**
 * Domain types. These mirror the data model in PRD 12.5, reduced to what the
 * browser-only build needs, and they are what gets written to the key-value
 * store (PRD 34.4).
 */

export type CurrencyCode = string;

export type RequestStatus =
  | 'draft'
  | 'sent'
  | 'collecting'
  | 'compared'
  | 'decided'
  | 'closed';

export type QuoteStatus =
  | 'waiting'
  | 'received'
  | 'needs-review'
  | 'confirmed'
  | 'declined'
  | 'expired';

export type Unit =
  | 'piece'
  | 'dozen'
  | 'pack'
  | 'box'
  | 'kg'
  | 'g'
  | 'litre'
  | 'metre'
  | 'hour'
  | 'day'
  | 'month'
  | 'job';

export interface RequestItem {
  id: string;
  description: string;
  quantity: number | null;
  unit: Unit | string;
  specs: string | null;
}

export interface WorkspaceSettings {
  baseCurrency: CurrencyCode;
  weights: CriteriaWeights;
  theme: 'light' | 'dark' | 'system';
  /** Ask before using corrections to improve extraction (opt-in, PRD 9.2). */
  shareCorrections: boolean;
}

export interface CriteriaWeights {
  cost: number;
  leadTime: number;
  paymentTerms: number;
  warranty: number;
  history: number;
}

export const DEFAULT_WEIGHTS: CriteriaWeights = {
  cost: 50,
  leadTime: 20,
  paymentTerms: 10,
  warranty: 10,
  history: 10,
};

export interface BuyingRequest {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  items: RequestItem[];
  deliveryLocation: string | null;
  requiredBy: string | null; // YYYY-MM-DD
  quoteDeadline: string | null; // YYYY-MM-DD
  currency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
  /** Vendor ids invited to this request. */
  vendorIds: string[];
}

export interface Vendor {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  category: string | null;
  notes: string | null;
  createdAt: string;
}

export interface TaxLine {
  name: string;
  rate: number | null;
  amount: number | null;
}

export interface QuoteLine {
  id: string;
  /** Set when the line was matched to a requested item. */
  requestItemId: string | null;
  description: string;
  quantity: number | null;
  unit: string | null;
  unitPrice: number | null;
  lineTotal: number | null;
  /** 0-1, from the model plus validation checks. */
  confidence: number;
}

export type FlagSeverity = 'info' | 'warn' | 'error';

export type FlagType =
  | 'arithmetic'
  | 'expired'
  | 'missing-tax'
  | 'missing-shipping'
  | 'incomplete'
  | 'outlier'
  | 'low-confidence'
  | 'unmatched-item'
  | 'prompt-injection';

export interface QuoteFlag {
  type: FlagType;
  severity: FlagSeverity;
  message: string;
}

export interface Quote {
  id: string;
  requestId: string;
  vendorId: string | null;
  vendorName: string;
  version: number;
  status: QuoteStatus;
  currency: CurrencyCode;
  quoteNumber: string | null;
  quoteDate: string | null;
  validUntil: string | null;
  lines: QuoteLine[];
  taxes: TaxLine[];
  shipping: number | null;
  discounts: number | null;
  /** The vendor's own printed total, copied not computed. */
  statedTotal: number | null;
  paymentTerms: string | null;
  leadTimeDays: number | null;
  warranty: string | null;
  notes: string | null;
  flags: QuoteFlag[];
  /** Overall confidence, 0-1. */
  confidence: number;
  sourceFileName: string | null;
  createdAt: string;
  /** Kept so a revised quote never destroys the earlier version. */
  supersedes: string | null;
}

export interface Decision {
  requestId: string;
  quoteId: string;
  vendorName: string;
  reason: string;
  decidedAt: string;
}

/** Landed cost breakdown, always computed in code (PRD 9.2, 10.1). */
export interface LandedCost {
  /** Currency the totals below are reported in (the comparison base). */
  currency: CurrencyCode;
  /** The currency the vendor actually quoted, when it differs. */
  originalCurrency?: CurrencyCode;
  /** True when the figures were converted to `currency`. */
  converted?: boolean;
  /** Multiplier applied from originalCurrency to currency. */
  rate?: number;
  /** Date the rate is stated for. */
  fxAsOf?: string;
  itemsTotal: number;
  taxesTotal: number;
  shipping: number;
  discounts: number;
  total: number;
  /** True when any input needed for a trustworthy total was missing. */
  incomplete: boolean;
  missing: string[];
}

export interface CriterionScore {
  key: keyof CriteriaWeights;
  label: string;
  /** Normalised 0-100 within this comparison. */
  score: number;
  weight: number;
  /** Human-readable justification, e.g. "9 days vs. required 28 Dec". */
  detail: string;
}

export interface RankedQuote {
  quoteId: string;
  vendorName: string;
  landed: LandedCost;
  totalScore: number;
  criteria: CriterionScore[];
  excluded: boolean;
  excludeReason?: string;
}

export interface Comparison {
  requestId: string;
  baseCurrency: CurrencyCode;
  weights: CriteriaWeights;
  ranked: RankedQuote[];
  cheapestQuoteId: string | null;
  bestValueQuoteId: string | null;
  generatedAt: string;
  /** What-if assumptions applied to this comparison, if any. */
  whatIf?: {
    quantityMultiplier: number;
    excludedQuoteIds: string[];
  };
  /** True when at least one quote was converted from another currency. */
  convertedCurrencies?: { from: string; rate: number; asOf: string }[];
}

/** One line of a split award: the cheapest eligible vendor for a request item. */
export interface SplitAwardLine {
  requestItemId: string;
  description: string;
  quantity: number | null;
  unit: string;
  quoteId: string;
  vendorName: string;
  amount: number;
  currency: CurrencyCode;
}

export interface SplitAward {
  lines: SplitAwardLine[];
  /** Total if every line went to its cheapest vendor. */
  combinedTotal: number;
  currency: CurrencyCode;
  /**
   * What the totals include. Always 'items': freight and tax are per-vendor and
   * cannot be split, so a split award is compared on item subtotals only.
   */
  basis: 'items';
  /** Cheapest single vendor that can supply everything, for comparison. */
  bestSingleVendor: { quoteId: string; vendorName: string; total: number } | null;
  /** combinedTotal minus the best single-vendor total (negative = saving). */
  delta: number | null;
  /** Items no eligible quote covers. */
  uncovered: { description: string; quantity: number | null; unit: string }[];
  /** How many vendors the award is spread across. */
  vendorCount: number;
}
