/**
 * Data access for the app (PRD 34.4 key/value layout).
 *
 * Keys are deliberately coarse: one request record, one quotes array per
 * request, one decision per request. Key-value storage has no joins, so every
 * view loads exactly what it needs and computes in the browser.
 */
import type { DbProvider } from '../lib/providers/types';
import { DEFAULT_WEIGHTS } from '../lib/domain/types';
import type {
  BuyingRequest,
  Decision,
  Quote,
  RequestItem,
  Vendor,
  WorkspaceSettings,
} from '../lib/domain/types';

const KEYS = {
  settings: 'settings',
  vendors: 'vendors',
  requests: 'requests',
  request: (id: string) => `request:${id}`,
  quotes: (requestId: string) => `quotes:${requestId}`,
  decision: (requestId: string) => `decision:${requestId}`,
};

export function newId(prefix = ''): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}${Date.now().toString(36)}${random}`;
}

export class Store {
  constructor(private readonly db: DbProvider) {}

  /* ------------------------------------------------------------- settings */

  async settings(): Promise<WorkspaceSettings> {
    const stored = await this.db.get<WorkspaceSettings>(KEYS.settings);
    if (stored) return { ...stored, weights: { ...DEFAULT_WEIGHTS, ...stored.weights } };
    return {
      baseCurrency: 'INR',
      weights: { ...DEFAULT_WEIGHTS },
      theme: 'system',
      shareCorrections: false,
    };
  }

  async saveSettings(settings: WorkspaceSettings): Promise<void> {
    await this.db.set(KEYS.settings, settings);
  }

  /* -------------------------------------------------------------- vendors */

  async vendors(): Promise<Vendor[]> {
    return (await this.db.get<Vendor[]>(KEYS.vendors)) ?? [];
  }

  async addVendor(vendor: Omit<Vendor, 'id' | 'createdAt'>): Promise<Vendor> {
    const vendors = await this.vendors();
    const record: Vendor = {
      ...vendor,
      id: newId('v_'),
      createdAt: new Date().toISOString(),
    };
    await this.db.set(KEYS.vendors, [...vendors, record]);
    return record;
  }

  async updateVendor(
    id: string,
    patch: Partial<Omit<Vendor, 'id' | 'createdAt'>>
  ): Promise<void> {
    const vendors = await this.vendors();
    await this.db.set(
      KEYS.vendors,
      vendors.map((vendor) => (vendor.id === id ? { ...vendor, ...patch } : vendor))
    );
  }

  async deleteVendor(id: string): Promise<void> {
    const vendors = await this.vendors();
    await this.db.set(
      KEYS.vendors,
      vendors.filter((vendor) => vendor.id !== id)
    );
  }

  /* ------------------------------------------------------------- requests */

  async requests(): Promise<BuyingRequest[]> {
    const index = (await this.db.get<BuyingRequest[]>(KEYS.requests)) ?? [];
    return index.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async request(id: string): Promise<BuyingRequest | null> {
    return this.db.get<BuyingRequest>(KEYS.request(id));
  }

  async saveRequest(request: BuyingRequest): Promise<void> {
    const updated = { ...request, updatedAt: new Date().toISOString() };
    await this.db.set(KEYS.request(request.id), updated);

    const index = (await this.db.get<BuyingRequest[]>(KEYS.requests)) ?? [];
    const without = index.filter((item) => item.id !== request.id);
    await this.db.set(KEYS.requests, [...without, updated]);
  }

  async createRequest(input: {
    title: string;
    description: string;
    items: RequestItem[];
    deliveryLocation: string | null;
    requiredBy: string | null;
    quoteDeadline: string | null;
    currency: string;
  }): Promise<BuyingRequest> {
    const now = new Date().toISOString();
    const request: BuyingRequest = {
      id: newId('r_'),
      title: input.title,
      description: input.description,
      status: 'collecting',
      items: input.items,
      deliveryLocation: input.deliveryLocation,
      requiredBy: input.requiredBy,
      quoteDeadline: input.quoteDeadline,
      currency: input.currency,
      createdAt: now,
      updatedAt: now,
      vendorIds: [],
    };
    await this.saveRequest(request);
    return request;
  }

  /** Duplicate a request into a fresh, empty one (PRD FR-2.6). */
  async duplicateRequest(id: string): Promise<BuyingRequest | null> {
    const source = await this.request(id);
    if (!source) return null;

    const copy = await this.createRequest({
      title: `${source.title} (copy)`,
      description: source.description,
      items: source.items.map((item, index) => ({
        ...item,
        id: `it_copy_${index}_${Date.now().toString(36)}`,
      })),
      deliveryLocation: source.deliveryLocation,
      requiredBy: source.requiredBy,
      quoteDeadline: source.quoteDeadline,
      currency: source.currency,
    });

    return { ...copy, vendorIds: source.vendorIds };
  }

  /**
   * Add a revised quote as a new version (PRD FR-4.6). The earlier version stays
   * in the history instead of being overwritten.
   */
  async addQuoteVersion(requestId: string, quote: Quote): Promise<Quote> {
    const quotes = await this.quotes(requestId);
    const previous = quotes.filter((item) => item.vendorName === quote.vendorName);
    const version = previous.reduce((max, item) => Math.max(max, item.version), 0) + 1;

    const revised: Quote = {
      ...quote,
      id: newId('q_'),
      version,
      supersedes: previous.sort((a, b) => b.version - a.version)[0]?.id ?? null,
      createdAt: new Date().toISOString(),
    };

    await this.saveQuotes(requestId, [...quotes, revised]);
    return revised;
  }

  async deleteRequest(id: string): Promise<void> {
    await this.db.remove(KEYS.request(id));
    await this.db.remove(KEYS.quotes(id));
    await this.db.remove(KEYS.decision(id));
    const index = (await this.db.get<BuyingRequest[]>(KEYS.requests)) ?? [];
    await this.db.set(
      KEYS.requests,
      index.filter((item) => item.id !== id)
    );
  }

  /* --------------------------------------------------------------- quotes */

  async quotes(requestId: string): Promise<Quote[]> {
    return (await this.db.get<Quote[]>(KEYS.quotes(requestId))) ?? [];
  }

  async saveQuotes(requestId: string, quotes: Quote[]): Promise<void> {
    await this.db.set(KEYS.quotes(requestId), quotes);
  }

  async upsertQuote(requestId: string, quote: Quote): Promise<void> {
    const quotes = await this.quotes(requestId);
    const index = quotes.findIndex((item) => item.id === quote.id);
    if (index === -1) quotes.push(quote);
    else quotes[index] = quote;
    await this.saveQuotes(requestId, quotes);
  }

  async removeQuote(requestId: string, quoteId: string): Promise<void> {
    const quotes = await this.quotes(requestId);
    await this.saveQuotes(
      requestId,
      quotes.filter((quote) => quote.id !== quoteId)
    );
  }

  /* ------------------------------------------------------------- decision */

  async decision(requestId: string): Promise<Decision | null> {
    return this.db.get<Decision>(KEYS.decision(requestId));
  }

  async saveDecision(decision: Decision): Promise<void> {
    await this.db.set(KEYS.decision(decision.requestId), decision);
    const request = await this.request(decision.requestId);
    if (request) {
      await this.saveRequest({ ...request, status: 'decided' });
    }
  }

  /** Wipe every key this app owns (PRD FR-1.4 "delete my data"). */
  async clearAll(): Promise<void> {
    const requests = await this.requests();
    for (const request of requests) {
      await this.db.remove(KEYS.request(request.id));
      await this.db.remove(KEYS.quotes(request.id));
      await this.db.remove(KEYS.decision(request.id));
    }
    await this.db.remove(KEYS.requests);
    await this.db.remove(KEYS.vendors);
    await this.db.remove(KEYS.settings);
  }

  /** Whole-account export (PRD FR-1.4, 36 data portability). */
  async exportJson(): Promise<string> {
    const requests = await this.requests();
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "F9XR's Quotyy",
      settings: await this.settings(),
      vendors: await this.vendors(),
      requests: await Promise.all(
        requests.map(async (request) => ({
          ...request,
          quotes: await this.quotes(request.id),
          decision: await this.decision(request.id),
        }))
      ),
    };
    return JSON.stringify(payload, null, 2);
  }
}
