/**
 * Puter.js adapter (PRD 34).
 *
 * The script is loaded once, lazily, and only on app routes — marketing pages
 * ship no third-party JavaScript. Pin the version by switching to the npm
 * package (PRD 36 "script pinning") if you want stricter control; the public
 * choice is documented in the README.
 */
type PuterGlobal = {
  auth?: {
    isSignedIn: () => boolean;
    signIn: () => Promise<unknown>;
    signOut: () => void;
    getUser: () => Promise<{ username?: string } | null>;
  };
  ai?: {
    chat: (
      prompt: string | Array<{ role: string; content: string }>,
      options?: Record<string, unknown>
    ) => Promise<unknown>;
    listModels?: () => Promise<Array<{ id?: string; name?: string }> | string[]>;
  };
  fs?: {
    write: (path: string, data: unknown, options?: Record<string, unknown>) => Promise<unknown>;
    read: (path: string) => Promise<Blob>;
    delete: (path: string) => Promise<unknown>;
  };
  kv?: {
    get: (key: string) => Promise<unknown>;
    set: (key: string, value: unknown) => Promise<unknown>;
    del: (key: string) => Promise<unknown>;
    list: (pattern?: string, returnValues?: boolean) => Promise<unknown>;
  };
};

declare global {
  interface Window {
    puter?: PuterGlobal;
  }
}

/**
 * The Puter SDK URL. Override with PUBLIC_PUTER_SRC to pin a version or self-host
 * the bundle (PRD 36 "script pinning"); the default is the versioned CDN build.
 */
const SCRIPT_SRC =
  (import.meta.env.PUBLIC_PUTER_SRC as string | undefined) ?? 'https://js.puter.com/v2/';

let loading: Promise<PuterGlobal> | null = null;

/** Give up after this long; a hung CDN must not hang the app. */
const LOAD_TIMEOUT_MS = 15_000;

/**
 * Load the Puter SDK once and resolve with the global.
 *
 * The promise is only cached while it is pending or after it resolves: a failed
 * load clears the cache so "Retry" can genuinely try again.
 */
export function loadPuter(): Promise<PuterGlobal> {
  if (window.puter) return Promise.resolve(window.puter);
  if (loading) return loading;

  const attempt = new Promise<PuterGlobal>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src^="${SCRIPT_SRC}"]`
    );
    const settle = () => {
      if (window.puter) resolve(window.puter);
      else reject(new Error('Puter loaded but window.puter is unavailable.'));
    };

    if (existing) {
      existing.addEventListener('load', settle, { once: true });
      existing.addEventListener('error', () => reject(new Error('Puter failed to load.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.addEventListener('load', settle, { once: true });
    script.addEventListener(
      'error',
      () =>
        reject(
          new Error(
            `Could not load the Puter SDK from ${SCRIPT_SRC}. A network filter, an extension, an offline connection or a Content-Security-Policy blocked it.`
          )
        ),
      { once: true }
    );
    document.head.append(script);
  });

  const guarded = attempt.then(
    (puter) => puter,
    (error: unknown) => {
      loading = null;
      throw error;
    }
  );

  loading = Promise.race([
    guarded,
    new Promise<PuterGlobal>((_, reject) => {
      setTimeout(() => {
        loading = null;
        reject(
          new Error(
            'Puter did not load within 15 seconds. Check your connection, then retry.'
          )
        );
      }, LOAD_TIMEOUT_MS);
    }),
  ]);

  return loading;
}

/** Detect the credit error so the UI can explain it in plain language. */
function translateError(error: unknown): Error {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unknown error';

  if (/insufficient_funds|insufficient funds|payment required|402/i.test(message)) {
    return new (class extends Error {
      name = 'InsufficientFundsError';
    })(
      'Your Puter account is out of credit. Add credit in Puter to keep extracting; everything already saved stays usable.'
    );
  }
  return new Error(message);
}

export async function puterAuth() {
  const puter = await loadPuter();
  if (!puter.auth) throw new Error('Puter auth is unavailable.');
  return puter.auth;
}

export async function puterChat(
  messages: Array<{ role: string; content: string }>,
  options?: Record<string, unknown>
): Promise<string> {
  const puter = await loadPuter();
  if (!puter.ai) throw new Error('Puter AI is unavailable.');

  try {
    const reply = await puter.ai.chat(messages, options);
    return extractContent(reply);
  } catch (error) {
    throw translateError(error);
  }
}

/** Responses arrive as a string, an object with message.content, or a block array. */
export function extractContent(reply: unknown): string {
  if (typeof reply === 'string') return reply;

  if (reply && typeof reply === 'object') {
    const candidate = reply as {
      message?: { content?: unknown };
      text?: unknown;
      result?: unknown;
    };

    const content = candidate.message?.content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content
        .map((part) =>
          part && typeof part === 'object' && 'text' in part
            ? String((part as { text: unknown }).text)
            : ''
        )
        .join('');
    }
    if (typeof candidate.text === 'string') return candidate.text;
    if (typeof candidate.result === 'string') return candidate.result;
  }

  return String(reply ?? '');
}
