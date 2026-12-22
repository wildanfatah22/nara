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
