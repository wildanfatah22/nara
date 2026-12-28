/**
 * Collision-resistant unique ID & Idempotency-Key generator using CSPRNG (`crypto.randomUUID` /
 * `expo-crypto`), with a timestamp fallback only if neither runtime API is present.
 */
declare const require: ((id: string) => unknown) | undefined;

export function randomUuid(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  if (typeof require === 'function') {
    try {
      const expoCrypto = require('expo-crypto') as { randomUUID?: () => string } | undefined;
      if (typeof expoCrypto?.randomUUID === 'function') {
        return expoCrypto.randomUUID();
      }
    } catch {
      // Fallback below when running outside Expo runtime (e.g. bare test harness).
    }
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Unique Idempotency-Key per confirmation session so retries/double-taps never debit twice. */
export function createIdempotencyKey(prefix = 'idem'): string {
  return `${prefix}-${randomUuid()}`;
}
