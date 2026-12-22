import type { EwalletSummaryItem } from '@/services/api/types';

export const EWALLET_PHONE_PATTERN = /^08\d{8,11}$/;

/**
 * Masked number the backend links for this provider: the provider's own row, else the first
 * wallet with a number in summary order (same rule as POST /ewallets/{code}/link).
 */
export function phoneOnFile(
  ewallets: readonly EwalletSummaryItem[] | undefined,
  providerCode: string
): string | null {
  const code = providerCode.toUpperCase();
  const own = ewallets?.find((w) => w.providerCode.toUpperCase() === code);
  return (
    own?.maskedPhoneNumber ?? ewallets?.find((w) => w.maskedPhoneNumber)?.maskedPhoneNumber ?? null
  );
}

export function maskPhone(phone: string): string {
  return `${phone.slice(0, 4)}****${phone.slice(-4)}`;
}

/** `WILDAN FATAHILLAH` -> `WI***N FA*******H`, as on wondr's top-up screens. */
export function maskHolderName(fullName: string): string {
  return fullName
    .trim()
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word.length <= 3
        ? `${word[0]}${'*'.repeat(word.length - 1)}`
        : `${word.slice(0, 2)}${'*'.repeat(word.length - 3)}${word.slice(-1)}`
    )
    .join(' ');
}

/** Only the last 4 digits stay visible: `081200001111` or `0812****1111` -> `*********1111`. */
export function maskPhoneTail(phone: string): string {
  return `*********${phone.replace(/\D/g, '').slice(-4)}`;
}
