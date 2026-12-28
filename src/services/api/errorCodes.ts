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
  'NARA-4020': 'UNKNOWN_ERROR',
  'NARA-4021': 'VALIDATION_ERROR',
  'NARA-4022': 'VALIDATION_ERROR',
  'NARA-4023': 'AUDIO_TOO_LARGE',
  'NARA-4024': 'DUPLICATE_RESOURCE',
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
  'AUDIO_TOO_LARGE',
  'DUPLICATE_RESOURCE',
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

/** Indonesian copy per code. nara-services' default messages are English. */
const FRIENDLY_MESSAGES: Partial<Record<ApiErrorCode, string>> = {
  VALIDATION_ERROR: 'Data yang dikirim belum sesuai. Periksa lagi, ya.',
  UNAUTHORIZED: 'Sesi kamu berakhir. Silakan masuk lagi.',
  TOKEN_EXPIRED: 'Sesi kamu berakhir. Silakan masuk lagi.',
  INVALID_PIN: 'PIN yang kamu masukkan salah.',
  FORBIDDEN: 'Kamu tidak punya akses untuk data ini.',
  NOT_FOUND: 'Data yang kamu cari tidak ditemukan.',
  DUPLICATE_TRANSACTION: 'Transaksi ini sudah diproses sebelumnya. Cek riwayat transaksi kamu.',
  INSUFFICIENT_BALANCE: 'Saldo kamu tidak cukup untuk transaksi ini.',
  PIN_LOCKED: 'PIN kamu terkunci sementara. Coba lagi dalam 15 menit.',
  RATE_LIMITED: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  INVALID_CREDENTIALS: 'Email atau PIN salah.',
  ACCOUNT_INACTIVE: 'Rekening tidak aktif atau diblokir. Hubungi BNI Call 1500046.',
  INVALID_BIOMETRIC_TOKEN: 'Login biometrik tidak dikenali. Silakan masuk dengan PIN.',
  BIOMETRIC_DEVICE_NOT_ENROLLED:
    'Perangkat ini belum terdaftar untuk biometrik. Masuk dengan PIN dulu.',
  INVALID_REFRESH_TOKEN: 'Sesi kamu berakhir. Silakan masuk lagi.',
  SESSION_INVALID: 'Sesi kamu berakhir. Silakan masuk lagi.',
  REFRESH_TOKEN_EXPIRED: 'Sesi kamu berakhir. Silakan masuk lagi.',
  AUDIO_TOO_LARGE: 'Ukuran rekaman suara terlalu besar (maksimal 5 MB). Coba rekam lebih singkat, ya.',
  DUPLICATE_RESOURCE: 'Kode atau alias ini sudah digunakan. Coba pakai yang lain, ya.',
  FEATURE_MAINTENANCE: 'Fitur ini sedang disiapkan. Coba lagi nanti, ya.',
  UNKNOWN_ERROR: GENERIC_ERROR_MESSAGE,
};

// shortcut: word-list language check, upgrade when nara-services returns localized messages.
const INDONESIAN_MARKERS =
  /\b(yang|tidak|belum|sudah|pernah|kamu|anda|silakan|coba|ini|itu|dan|atau|untuk|dengan|saldo|sedang|lagi|salah|gagal|berhasil|rekening|nominal|sesi|masuk|ditemukan|diblokir|terkunci)\b/i;

/** Backend messages written in Indonesian are specific (e.g. "Voucher ini sudah pernah digunakan."). */
function isIndonesian(message: string): boolean {
  return INDONESIAN_MARKERS.test(message);
}

/** Message shown to the user: the backend's own if Indonesian, else our copy for the code. */
export function userFacingMessage(code: ApiErrorCode, backendMessage?: string | null): string {
  const message = backendMessage?.trim();
  if (message && isIndonesian(message)) return message;
  return FRIENDLY_MESSAGES[code] ?? message ?? GENERIC_ERROR_MESSAGE;
}

export interface ParsedApiError {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

/** Reads the nara-services error envelope into code, user-facing message and details. */
export function parseApiErrorBody(body: ApiResponse<unknown> | undefined | null): ParsedApiError {
  const error = body?.error;
  const code = toApiErrorCode(error?.errorCode);
  const message = userFacingMessage(code, error?.message);

  const details: Record<string, unknown> | undefined =
    error?.validationErrors && error.validationErrors.length > 0
      ? { ...(error.details ?? {}), validationErrors: error.validationErrors }
      : error?.details;

  return { code, message, details };
}
