/**
 * Mock adapter (PRD 29, 37): used by the no-sign-in demo, by tests and by the
 * screenshot job, which cannot sign in to a real account.
 *
 * Data persists in localStorage so a demo survives a refresh, and never leaves
 * the browser.
 */
import type {
  AiProvider,
  AuthProvider,
  ChatMessage,
  DbProvider,
  StorageProvider,
} from '../providers/types';

const NS = 'quotyy:demo:';

export const mockAuthProvider: AuthProvider = {
  kind: 'mock',
  async isSignedIn() {
    return localStorage.getItem(`${NS}session`) === 'demo';
  },
  async signIn() {
    localStorage.setItem(`${NS}session`, 'demo');
  },
  async signOut() {
    localStorage.removeItem(`${NS}session`);
  },
  async getUser() {
    return localStorage.getItem(`${NS}session`) === 'demo'
      ? { username: 'demo' }
      : null;
  },
};

/**
 * Three canned extractions so the demo shows a real comparison without AI cost.
 * Each call returns the next vendor, so adding three quotes in the demo produces
 * the same spread the product page illustrates.
 */
function demoExtraction(index: number): string {
  const inDays = (days: number) =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

  const vendors = [
    {
      vendor_name: 'Kaveri Print Works',
      quote_number: 'KP-2481',
      currency: 'INR',
      line_items: [
        {
          description: 'A5 4-page brochures, 4-colour, 130 gsm art paper, matt lamination',
          quantity: 500,
          unit: 'piece',
          unit_price: 82.4,
          line_total: 41200,
          confidence: 0.94,
        },
        {
          description: 'Matt lamination',
          quantity: 500,
          unit: 'piece',
          unit_price: 1.8,
          line_total: 900,
          confidence: 0.88,
        },
      ],
      taxes: [{ name: 'GST', rate: 0.18, amount: 7578 }],
      shipping: 1800,
      total: 51478,
      payment_terms: '50% advance, balance on delivery',
      lead_time_days: 9,
      warranty: 'Reprint for print defects',
    },
    {
      vendor_name: 'Sundar Offset',
      quote_number: 'SO-7712',
      currency: 'INR',
      line_items: [
        {
          description: 'A5 4-page brochures, 4-colour, 130 gsm art paper, matt lamination',
          quantity: 500,
          unit: 'piece',
          unit_price: 79.6,
          line_total: 39800,
          confidence: 0.91,
        },
      ],
      taxes: [{ name: 'GST', rate: 0.18, amount: 7164 }],
      shipping: 4200,
      total: 51164,
      payment_terms: '100% advance',
      lead_time_days: 16,
      warranty: null,
    },
    {
      vendor_name: 'Bluecrest Digital',
      quote_number: 'BD-9930',
      currency: 'INR',
      line_items: [
        {
          description: 'A5 4-page brochures, 4-colour, 130 gsm art paper, matt lamination',
          quantity: 500,
          unit: 'piece',
          unit_price: 89,
          line_total: 44500,
          confidence: 0.96,
        },
        {
          description: 'Delivery',
          quantity: 1,
          unit: 'job',
          unit_price: 1200,
          line_total: 1200,
          confidence: 0.9,
        },
      ],
      taxes: [{ name: 'GST', rate: 0.18, amount: 8226 }],
      shipping: 0,
      total: 53926,
      payment_terms: '30 days credit',
      lead_time_days: 11,
      warranty: '12 months on print quality',
    },
  ];

  const vendor = vendors[index % vendors.length];

  return JSON.stringify({
    ...vendor,
    quote_date: new Date().toISOString().slice(0, 10),
    valid_until: inDays(14),
    discounts: 0,
    notes: null,
  });
}

let demoCallCount = 0;

export const mockAiProvider: AiProvider = {
  kind: 'mock',

  async chat(messages: ChatMessage[]) {
    const system = messages.find((message) => message.role === 'system')?.content ?? '';
    if (system.includes('structured request line items')) {
      return JSON.stringify({
        title: '500 A5 brochures',
        summary: 'Print job, delivered to Hyderabad before 28 December.',
        items: [
          {
            description: 'A5 4-page brochure, 4-colour, 130 gsm art, matt lamination',
            quantity: 500,
            unit: 'piece',
            specs: '4-colour both sides, matt lamination, 130 gsm art paper',
          },
        ],
        delivery_location: 'Hyderabad',
        required_by: null,
        questions: ['Which date must the brochures arrive by?', 'Is delivery inside the price?'],
      });
    }
    const reply = demoExtraction(demoCallCount);
    demoCallCount += 1;
    return reply;
  },

  async listModels() {
    return ['mock-model'];
  },
};

export const mockStorageProvider: StorageProvider = {
  kind: 'mock',
  async write(path, content) {
    if (typeof content === 'string') {
      localStorage.setItem(`${NS}fs:${path}`, content);
      return;
    }
    const text = await content.text();
    localStorage.setItem(`${NS}fs:${path}`, text);
  },
  async read(path) {
    const value = localStorage.getItem(`${NS}fs:${path}`);
    if (value === null) throw new Error(`File not found: ${path}`);
    return new Blob([value]);
  },
  async remove(path) {
    localStorage.removeItem(`${NS}fs:${path}`);
  },
  async exists(path) {
    return localStorage.getItem(`${NS}fs:${path}`) !== null;
  },
};

export const mockDbProvider: DbProvider = {
  kind: 'mock',
  async get<T>(key: string) {
    const raw = localStorage.getItem(`${NS}kv:${key}`);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  async set<T>(key: string, value: T) {
    localStorage.setItem(`${NS}kv:${key}`, JSON.stringify(value));
  },
  async remove(key) {
    localStorage.removeItem(`${NS}kv:${key}`);
  },
  async list(prefix) {
    const keys: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(`${NS}kv:${prefix}`)) {
        keys.push(key.slice(`${NS}kv:`.length));
      }
    }
    return keys;
  },
};
