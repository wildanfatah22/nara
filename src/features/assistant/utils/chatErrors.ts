import { ApiClientError } from '@/services/api/types';

export const CHAT_FAILURE_TEXT = 'Maaf, asisten sedang sibuk. Silakan coba beberapa saat lagi.';

export interface ChatFailure {
  /** Shown in NARA's bubble. */
  text: string;
  /** Whether sending the same message again could succeed. */
  retryable: boolean;
}

/**
 * Turns a failed `/assistant/chat` call into NARA's reply. Uses the backend's own message
 * (already friendly Indonesian copy) and only offers a retry for temporary problems:
 * no connection or timeout, rate limiting, and server errors.
 */
export function describeChatFailure(err: unknown): ChatFailure {
  if (!(err instanceof ApiClientError)) {
    return { text: CHAT_FAILURE_TEXT, retryable: true };
  }

  const isTemporary =
    err.code === 'NETWORK_ERROR' ||
    err.code === 'TIMEOUT' ||
    err.code === 'RATE_LIMITED' ||
    err.status >= 500;

  // A 503 "feature not ready" won't fix itself on retry.
  const retryable = isTemporary && err.code !== 'FEATURE_MAINTENANCE';

  return { text: err.message.trim() || CHAT_FAILURE_TEXT, retryable };
}
