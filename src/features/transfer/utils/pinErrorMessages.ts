import { ApiClientError } from '@/services/api/types';
import { formatWIBClock } from '@/utils/formatters';

export interface PinErrorDescription {
  /** True when the PIN is locked (backend revokes every session at that point). */
  locked: boolean;
  message: string;
}

const GENERIC_FAILURE = 'Transaksi gagal diproses. Silakan coba kembali.';

/** Turns a transaction/PIN error into the message shown on the PIN screen. */
export function describePinError(err: unknown): PinErrorDescription {
  if (!(err instanceof ApiClientError)) {
    return { locked: false, message: GENERIC_FAILURE };
  }

  if (err.code === 'PIN_LOCKED') {
    const lockedUntil = err.details?.lockedUntil;
    const clock = typeof lockedUntil === 'string' ? formatWIBClock(lockedUntil) : '';
    return {
      locked: true,
      message: clock ? `${err.message} Bisa dicoba lagi pukul ${clock}.` : err.message,
    };
  }

  if (err.code === 'INVALID_PIN') {
    const remaining = err.details?.remainingAttempts;
    const alreadyMentioned = /percobaan/i.test(err.message);
    return {
      locked: false,
      message:
        typeof remaining === 'number' && !alreadyMentioned
          ? `${err.message} Sisa ${remaining} percobaan.`
          : err.message,
    };
  }

  return { locked: false, message: err.message || GENERIC_FAILURE };
}
