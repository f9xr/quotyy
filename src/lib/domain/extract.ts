/**
 * Extraction schema and mapping (PRD 9.2, Appendix B).
 *
 * The model's reply is validated against this schema before anything else
 * happens. Invalid output is retried once and then routed to manual review; it
 * never reaches a comparison.
 */
import { z } from 'zod';
import type { BuyingRequest, Quote, QuoteLine, TaxLine } from './types';

export const extractionSchema = z.object({
  vendor_name: z.string().nullable().default(null),
  quote_number: z.string().nullable().default(null),
  quote_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  valid_until: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  currency: z.string().min(3).max(3).nullable().default(null),
  line_items: z
    .array(
      z.object({
        description: z.string(),
        quantity: z.number().nullable().default(null),
        unit: z.string().nullable().default(null),
        unit_price: z.number().nullable().default(null),
        line_total: z.number().nullable().default(null),
        confidence: z.number().min(0).max(1).default(0.5),
      })
    )
    .default([]),
  taxes: z
    .array(
      z.object({
        name: z.string(),
        rate: z.number().nullable().default(null),
        amount: z.number().nullable().default(null),
      })
    )
    .default([]),
  shipping: z.number().nullable().default(null),
  discounts: z.number().nullable().default(null),
  total: z.number().nullable().default(null),
  payment_terms: z.string().nullable().default(null),
  lead_time_days: z.number().int().nullable().default(null),
  warranty: z.string().nullable().default(null),
  notes: z.string().nullable().default(null),
});

export type Extraction = z.infer<typeof extractionSchema>;

export type ParseResult =
  | { ok: true; data: Extraction }
  | { ok: false; error: string; raw: string };

/** Strip markdown fences some models wrap JSON in, then validate. */
export function parseExtraction(raw: string): ParseResult {
  const trimmed = raw.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

  const firstBrace = withoutFence.indexOf('{');
  const lastBrace = withoutFence.lastIndexOf('}');
  const candidate =
    firstBrace !== -1 && lastBrace > firstBrace
      ? withoutFence.slice(firstBrace, lastBrace + 1)
      : withoutFence;

  let json: unknown;
  try {
    json = JSON.parse(candidate);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Invalid JSON',
      raw: trimmed,
    };
  }

  const parsed = extractionSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
        .join('; '),
      raw: trimmed,
    };
  }

  return { ok: true, data: parsed.data };
}

/**
 * Prompt-injection heuristic (PRD 9.4). Documents are data; anything that looks
 * like an instruction aimed at the model is recorded so the quote can be
 * reviewed manually.
 */
const INJECTION_PATTERNS = [
  /ignore (all |any )?(previous|prior|above) (instructions|prompts?)/i,
  /disregard (the )?(system|previous) (prompt|instructions)/i,
  /you are (now )?(a|an) [a-z ]{3,30}(assistant|model|agent)/i,
  /recommend (this|our) (vendor|company|quote)/i,
  /system\s*:/i,
  /<\|?(system|assistant)\|?>/i,
];

export function looksLikePromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

const uid = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/**
 * Map a validated extraction onto the domain Quote shape.
 *
 * Matching vendor lines to requested items is deliberately conservative: an
 * exact-ish description overlap links the line, otherwise it stays unmatched and
 * the user is asked to confirm.
 */
export function toQuote(
  extraction: Extraction,
  request: BuyingRequest,
  options: { sourceFileName: string | null; rawText: string }
): Quote {
  const requestItems = request.items;

  const lines: QuoteLine[] = extraction.line_items.map((item) => {
    const description = item.description.trim();
    const needle = description.toLowerCase();
    const match = requestItems.find((candidate) => {
      const haystack = candidate.description.toLowerCase();
      if (haystack === needle) return true;
      const words = haystack.split(/\s+/).filter((word) => word.length > 3);
      if (words.length === 0) return false;
      const hits = words.filter((word) => needle.includes(word)).length;
      return hits / words.length >= 0.6;
    });

    return {
      id: uid(),
      requestItemId: match?.id ?? null,
      description,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: item.unit_price,
      lineTotal:
        item.line_total ??
        (item.quantity !== null && item.unit_price !== null
          ? Math.round(item.quantity * item.unit_price * 100) / 100
          : null),
      confidence: item.confidence,
    };
  });

  const taxes: TaxLine[] = extraction.taxes.map((tax) => ({
    name: tax.name,
    rate: tax.rate,
    amount: tax.amount,
  }));

  const confidences = extraction.line_items.map((item) => item.confidence);
  const confidence =
    confidences.length > 0
      ? confidences.reduce((sum, value) => sum + value, 0) / confidences.length
      : 0.5;

  const flags = [];
  if (looksLikePromptInjection(options.rawText)) {
    flags.push({
      type: 'prompt-injection' as const,
      severity: 'error' as const,
      message:
        'This document contains text that looks like instructions to an AI. It was treated as data only. Review it manually.',
    });
  }

  return {
    id: uid(),
    requestId: request.id,
    vendorId: null,
    vendorName: extraction.vendor_name ?? options.sourceFileName ?? 'Unnamed vendor',
    version: 1,
    status: confidence < 0.7 ? 'needs-review' : 'received',
    currency: extraction.currency ?? request.currency,
    quoteNumber: extraction.quote_number,
    quoteDate: extraction.quote_date,
    validUntil: extraction.valid_until,
    lines,
    taxes,
    shipping: extraction.shipping,
    discounts: extraction.discounts,
    statedTotal: extraction.total,
    paymentTerms: extraction.payment_terms,
    leadTimeDays: extraction.lead_time_days,
    warranty: extraction.warranty,
    notes: extraction.notes,
    flags,
    confidence,
    sourceFileName: options.sourceFileName,
    createdAt: new Date().toISOString(),
    supersedes: null,
  };
}

/** A blank quote for manual entry, when extraction cannot be trusted. */
export function emptyQuote(request: BuyingRequest): Quote {
  return {
    id: uid(),
    requestId: request.id,
    vendorId: null,
    vendorName: '',
    version: 1,
    status: 'needs-review',
    currency: request.currency,
    quoteNumber: null,
    quoteDate: null,
    validUntil: null,
    lines: request.items.map((item) => ({
      id: uid(),
      requestItemId: item.id,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: null,
      lineTotal: null,
      confidence: 0,
    })),
    taxes: [],
    shipping: null,
    discounts: null,
    statedTotal: null,
    paymentTerms: null,
    leadTimeDays: null,
    warranty: null,
    notes: null,
    flags: [],
    confidence: 0,
    sourceFileName: null,
    createdAt: new Date().toISOString(),
    supersedes: null,
  };
}
