/**
 * Provider interfaces (PRD 9.2 "model-agnostic interface", 37 "dependency on one
 * platform").
 *
 * Every platform capability the app needs sits behind one of these four
 * interfaces, so Puter can be swapped for another backend, and tests and the demo
 * can run against the mock adapter with no account at all.
 */

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type ChatOptions = {
  model?: string;
  temperature?: number;
  /** Hint that the reply must be JSON. */
  json?: boolean;
};

export interface AuthProvider {
  readonly kind: string;
  isSignedIn(): Promise<boolean>;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  getUser(): Promise<{ username: string } | null>;
}

export interface AiProvider {
  readonly kind: string;
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<string>;
  listModels(): Promise<string[]>;
}

export interface StorageProvider {
  readonly kind: string;
  write(path: string, content: string | Blob): Promise<void>;
  read(path: string): Promise<Blob>;
  remove(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
}

export interface DbProvider {
  readonly kind: string;
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}

export interface Providers {
  auth: AuthProvider;
  ai: AiProvider;
  storage: StorageProvider;
  db: DbProvider;
  /** 'puter' when signed in to a real account, 'mock' in demo or test mode. */
  kind: 'puter' | 'mock';
}

/** Thrown when the user's Puter credit is exhausted (PRD 36). */
export class InsufficientFundsError extends Error {
  constructor(message = 'Your Puter credit is exhausted.') {
    super(message);
    this.name = 'InsufficientFundsError';
  }
}

/** Thrown when the AI reply cannot be trusted even after one retry. */
export class ExtractionError extends Error {
  constructor(
    message: string,
    readonly raw?: string
  ) {
    super(message);
    this.name = 'ExtractionError';
  }
}
