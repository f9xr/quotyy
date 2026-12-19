/**
 * Seeded sample data for demo mode (PRD 37: the demo must show the product
 * without an account, and without pretending real quotes exist).
 *
 * Three vendors, two line items, one quote in another currency and one expired
 * quote, so every part of the comparison has something to show: conversion,
 * exclusion, split award, per-unit prices and a decision.
 */
import { detectFlags } from '../lib/domain/cost';
import { toQuote, type Extraction } from '../lib/domain/extract';
import type { BuyingRequest, Quote, RequestItem } from '../lib/domain/types';
import type { Store } from './store';

const iso = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

function extraction(overrides: Partial<Extraction> & { vendor_name: string }): Extraction {
  return {
    vendor_name: overrides.vendor_name,
    quote_number: overrides.quote_number ?? 'Q-1000',
    quote_date: overrides.quote_date ?? iso(0),
    valid_until: overrides.valid_until ?? iso(14),
    currency: overrides.currency ?? 'INR',
    line_items: overrides.line_items ?? [],
    taxes: overrides.taxes ?? [{ name: 'GST', rate: 0.18, amount: null }],
    shipping: overrides.shipping ?? null,
    discounts: overrides.discounts ?? 0,
    total: overrides.total ?? null,
    payment_terms: overrides.payment_terms ?? null,
    lead_time_days: overrides.lead_time_days ?? null,
    warranty: overrides.warranty ?? null,
    notes: overrides.notes ?? null,
  };
}

export async function seedDemoData(store: Store): Promise<string> {
  const items: RequestItem[] = [
    {
      id: 'demo_item_brochure',
      description: 'A5 4-page brochure, 4-colour, 130 gsm art paper, matt lamination',
      quantity: 500,
      unit: 'piece',
      specs: '4-colour both sides, matt lamination',
    },
    {
      id: 'demo_item_flyer',
      description: 'A5 flyer, single side, 90 gsm paper',
      quantity: 2000,
      unit: 'piece',
      specs: 'single side, 90 gsm',
    },
  ];

  const request: BuyingRequest = await store.createRequest({
    title: 'Q1 print run',
    description:
      '500 A5 brochures and 2000 flyers for the January campaign, delivered to Hyderabad before the launch.',
    items,
    deliveryLocation: 'Hyderabad',
    requiredBy: iso(21),
    quoteDeadline: iso(7),
    currency: 'INR',
  });

  const raw = [
    extraction({
      vendor_name: 'Kaveri Print Works',
      quote_number: 'KP-2481',
      line_items: [
        {
          description: items[0].description,
          quantity: 500,
          unit: 'piece',
          unit_price: 82.4,
          line_total: 41200,
          confidence: 0.95,
        },
        {
          description: items[1].description,
          quantity: 2000,
          unit: 'piece',
          unit_price: 2.1,
          line_total: 4200,
          confidence: 0.92,
        },
      ],
      taxes: [{ name: 'GST', rate: 0.18, amount: null }],
      shipping: 1800,
      total: 54600,
      payment_terms: '50% advance, balance on delivery',
      lead_time_days: 9,
      warranty: 'Reprint for print defects',
    }),
    extraction({
      vendor_name: 'Sundar Offset',
      quote_number: 'SO-7712',
      line_items: [
        {
          description: items[0].description,
          quantity: 500,
          unit: 'piece',
          unit_price: 76.0,
          line_total: 38000,
          confidence: 0.9,
        },
        {
          description: items[1].description,
          quantity: 2000,
          unit: 'piece',
          unit_price: 1.95,
          line_total: 3900,
          confidence: 0.86,
        },
      ],
      taxes: [{ name: 'GST', rate: 0.18, amount: null }],
      shipping: 4200,
      total: 54396,
      payment_terms: '100% advance',
      lead_time_days: 24,
      warranty: null,
      // Already past its validity, so the ranking excludes it by default.
      valid_until: iso(-2),
    }),
    extraction({
      vendor_name: 'Bluecrest Digital',
      quote_number: 'BD-9930',
      currency: 'USD',
      line_items: [
        {
          description: items[0].description,
          quantity: 500,
          unit: 'piece',
          unit_price: 1.08,
          line_total: 540,
          confidence: 0.97,
        },
        {
          description: items[1].description,
          quantity: 2000,
          unit: 'piece',
          unit_price: 0.019,
          line_total: 38,
          confidence: 0.94,
        },
      ],
      taxes: [{ name: 'GST', rate: 0.18, amount: null }],
      shipping: 14.5,
      total: 684,
      payment_terms: '30 days credit',
      lead_time_days: 11,
      warranty: '12 months on print quality',
    }),
  ];

  const quotes: Quote[] = raw.map((item, index) => {
    const quote = toQuote(item, request, {
      sourceFileName: `${item.vendor_name?.replace(/\s+/g, '-').toLowerCase()}.pdf`,
      rawText: 'Sample quotation',
    });
    quote.id = `demo_quote_${index}`;
    quote.flags = detectFlags(
      quote,
      request.items.map((requestItem) => requestItem.id)
    );
    return quote;
  });

  await store.saveQuotes(request.id, quotes);
  return request.id;
}
