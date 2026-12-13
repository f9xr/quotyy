/**
 * Puter adapter: auth, ai, storage and key-value storage behind the provider
 * interfaces (PRD 34.2, 38.1).
 */
import { loadPuter, puterAuth, puterChat, extractContent } from './client';
import type {
  AiProvider,
  AuthProvider,
  ChatMessage,
  ChatOptions,
  DbProvider,
  StorageProvider,
} from '../providers/types';

export const puterAuthProvider: AuthProvider = {
  kind: 'puter',

  async isSignedIn() {
    const auth = await puterAuth();
    return auth.isSignedIn();
  },

  async signIn() {
    const auth = await puterAuth();
    await auth.signIn();
  },

  async signOut() {
    const auth = await puterAuth();
    auth.signOut();
  },

  async getUser() {
    const auth = await puterAuth();
    const user = await auth.getUser();
    return user?.username ? { username: user.username } : null;
  },
};

export const puterAiProvider: AiProvider = {
  kind: 'puter',

  async chat(messages: ChatMessage[], options?: ChatOptions) {
    return puterChat(messages, {
      model: options?.model,
      temperature: options?.temperature,
    });
  },

  async listModels() {
    const puter = await loadPuter();
    if (!puter.ai?.listModels) return [];
    try {
      const models = await puter.ai.listModels();
      if (Array.isArray(models)) {
        return models
          .map((model) =>
            typeof model === 'string' ? model : (model.id ?? model.name ?? '')
          )
          .filter(Boolean);
      }
      return [];
    } catch {
      return [];
    }
  },
};

export const puterStorageProvider: StorageProvider = {
  kind: 'puter',

  async write(path, content) {
    const puter = await loadPuter();
    if (!puter.fs) throw new Error('Puter file storage is unavailable.');
    await puter.fs.write(path, content, { createMissingParents: true });
  },

  async read(path) {
    const puter = await loadPuter();
    if (!puter.fs) throw new Error('Puter file storage is unavailable.');
    return puter.fs.read(path);
  },

  async remove(path) {
    const puter = await loadPuter();
    if (!puter.fs) throw new Error('Puter file storage is unavailable.');
    await puter.fs.delete(path);
  },

  async exists(path) {
    try {
      await this.read(path);
      return true;
    } catch {
      return false;
    }
  },
};

export const puterDbProvider: DbProvider = {
  kind: 'puter',

  async get<T>(key: string) {
    const puter = await loadPuter();
    if (!puter.kv) throw new Error('Puter key-value storage is unavailable.');
    const value = await puter.kv.get(key);
    if (value === null || value === undefined) return null;
    if (typeof value === 'string') {
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as unknown as T;
      }
    }
    return value as T;
  },

  async set<T>(key: string, value: T) {
    const puter = await loadPuter();
    if (!puter.kv) throw new Error('Puter key-value storage is unavailable.');
    // Store JSON strings so the value survives round-trips unchanged.
    await puter.kv.set(key, JSON.stringify(value));
  },

  async remove(key) {
    const puter = await loadPuter();
    if (!puter.kv) throw new Error('Puter key-value storage is unavailable.');
    await puter.kv.del(key);
  },

  async list(prefix) {
    const puter = await loadPuter();
    if (!puter.kv) throw new Error('Puter key-value storage is unavailable.');
    const result = await puter.kv.list(`${prefix}*`, false);
    if (Array.isArray(result)) {
      return result.map((item) =>
        typeof item === 'string' ? item : String((item as { key?: string }).key ?? '')
      );
    }
    if (result && typeof result === 'object' && 'keys' in result) {
      const keys = (result as { keys: unknown }).keys;
      if (Array.isArray(keys)) return keys.map(String);
    }
    return [];
  },
};

export { extractContent };
