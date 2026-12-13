/**
 * Provider selection (PRD 34, 37).
 *
 * Demo mode wins when asked for explicitly, so tests, screenshots and curious
 * visitors never touch a real Puter account. Otherwise the Puter adapter is used
 * and the app shows a sign-in gate.
 */
import {
  mockAiProvider,
  mockAuthProvider,
  mockDbProvider,
  mockStorageProvider,
} from '../mock';
import {
  puterAiProvider,
  puterAuthProvider,
  puterDbProvider,
  puterStorageProvider,
} from '../puter';
import type { Providers } from './types';

export function demoRequested(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return (
    params.get('demo') === '1' ||
    window.location.hash.includes('demo=1') ||
    localStorage.getItem('quotyy:demo') === '1'
  );
}

export function createProviders(options?: { demo?: boolean }): Providers {
  const demo = options?.demo ?? demoRequested();

  if (demo) {
    return {
      auth: mockAuthProvider,
      ai: mockAiProvider,
      storage: mockStorageProvider,
      db: mockDbProvider,
      kind: 'mock',
    };
  }

  return {
    auth: puterAuthProvider,
    ai: puterAiProvider,
    storage: puterStorageProvider,
    db: puterDbProvider,
    kind: 'puter',
  };
}
