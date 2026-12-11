import type { ApiErrorCode, ApiResponse } from './types';

/** nara-services `errorCode` → app error code (see nara-services ErrorCodeEnum). */
export const BACKEND_ERROR_CODE_MAP: Readonly<Record<string, ApiErrorCode>> = {
  'NARA-4000': 'VALIDATION_ERROR',
  'NARA-4001': 'UNAUTHORIZED',
  'NARA-4002': 'TOKEN_EXPIRED',
  'NARA-4003': 'INVALID_PIN',
  'NARA-4004': 'FORBIDDEN',
  'NARA-4005': 'NOT_FOUND',
  'NARA-4006': 'DUPLICATE_TRANSACTION',
  'NARA-4007': 'INSUFFICIENT_BALANCE',
  'NARA-4008': 'PIN_LOCKED',
  'NARA-4009': 'RATE_LIMITED',
  'NARA-4010': 'INVALID_CREDENTIALS',
  'NARA-4011': 'ACCOUNT_INACTIVE',
  'NARA-4012': 'INVALID_BIOMETRIC_TOKEN',
  'NARA-4013': 'BIOMETRIC_DEVICE_NOT_ENROLLED',
  'NARA-4014': 'INVALID_CREDENTIALS',
  'NARA-4015': 'INVALID_CREDENTIALS',
  'NARA-4016': 'INVALID_REFRESH_TOKEN',
  'NARA-4017': 'SESSION_INVALID',
  'NARA-4018': 'REFRESH_TOKEN_EXPIRED',
  'NARA-4019': 'NOT_FOUND',
  'NARA-5000': 'UNKNOWN_ERROR',
  'NARA-5001': 'FEATURE_MAINTENANCE',
};

const SEMANTIC_CODES: ReadonlySet<string> = new Set<ApiErrorCode>([
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'TOKEN_EXPIRED',
  'INVALID_PIN',
  'FORBIDDEN',
  'NOT_FOUND',
  'DUPLICATE_TRANSACTION',
  'INSUFFICIENT_BALANCE',
  'PIN_LOCKED',
  'RATE_LIMITED',
  'INVALID_CREDENTIALS',
  'ACCOUNT_INACTIVE',
  'INVALID_BIOMETRIC_TOKEN',
  'BIOMETRIC_DEVICE_NOT_ENROLLED',
  'INVALID_REFRESH_TOKEN',
  'SESSION_INVALID',
  'REFRESH_TOKEN_EXPIRED',
  'FEATURE_MAINTENANCE',
  'NETWORK_ERROR',
  'TIMEOUT',
  'UNKNOWN_ERROR',
]);

function isSemanticCode(raw: string): raw is ApiErrorCode {
  return SEMANTIC_CODES.has(raw);
}

/** Translates a backend code (or an already-semantic code) to `ApiErrorCode`. */
export function toApiErrorCode(raw: string | null | undefined): ApiErrorCode {
  if (!raw) return 'UNKNOWN_ERROR';
  return BACKEND_ERROR_CODE_MAP[raw] ?? (isSemanticCode(raw) ? raw : 'UNKNOWN_ERROR');
}

/** Codes after which the session can't be recovered by a refresh: log out locally. */
export const SESSION_TERMINATING_CODES: ReadonlySet<ApiErrorCode> = new Set<ApiErrorCode>([
  'SESSION_INVALID',
  'INVALID_REFRESH_TOKEN',
  'REFRESH_TOKEN_EXPIRED',
  'ACCOUNT_INACTIVE',
]);

/** Codes for which a token refresh + one retry is worth trying. */
export const REFRESHABLE_CODES: ReadonlySet<ApiErrorCode> = new Set<ApiErrorCode>([
  'TOKEN_EXPIRED',
  'UNAUTHORIZED',
]);

const GENERIC_ERROR_MESSAGE = 'Terjadi kesalahan pada sistem. Coba lagi nanti.';

/** Friendly fallbacks for codes whose backend message might be missing. */
const FALLBACK_MESSAGES: Partial<Record<ApiErrorCode, string>> = {
  FEATURE_MAINTENANCE: 'Fitur ini sedang disiapkan. Coba lagi nanti, ya.',
  RATE_LIMITED: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  SESSION_INVALID: 'Sesi kamu berakhir. Silakan masuk lagi.',
};

export interface ParsedApiError {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

/** Reads the nara-services error envelope into code, user-facing message and details. */
export function parseApiErrorBody(body: ApiResponse<unknown> | undefined | null): ParsedApiError {
  const error = body?.error;
  const code = toApiErrorCode(error?.errorCode);
  const message = error?.message?.trim() || FALLBACK_MESSAGES[code] || GENERIC_ERROR_MESSAGE;

  const details: Record<string, unknown> | undefined =
    error?.validationErrors && error.validationErrors.length > 0
      ? { ...(error.details ?? {}), validationErrors: error.validationErrors }
      : error?.details;

  return { code, message, details };
}
