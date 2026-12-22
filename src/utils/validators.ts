export const MAX_RECIPIENT_ALIAS_LENGTH = 25;
export const MAX_TRANSFER_NOTE_LENGTH = 50;
export const PIN_LENGTH = 6;

export interface AmountValidationResult {
  valid: boolean;
  errorMessage: string | null;
}

/** Whole rupiah, at least Rp10.000, and amount + admin fee must fit the effective balance. */
export function validateTransferAmount(
  amount: number,
  effectiveBalance: number,
  adminFee: number
): AmountValidationResult {
  if (!Number.isInteger(amount) || amount <= 0) {
    return { valid: false, errorMessage: 'Masukkan nominal transfer lebih dari Rp0.' };
  }
  if (amount < 10000) {
    return { valid: false, errorMessage: 'Minimal transfer adalah Rp10.000.' };
  }
  if (amount + adminFee > effectiveBalance) {
    return {
      valid: false,
      errorMessage: 'Saldo efektif tidak mencukupi untuk nominal dan biaya transaksi.',
    };
  }
  return { valid: true, errorMessage: null };
}

/** Saved recipient alias: 1..25 chars after trimming. */
export function validateRecipientAlias(alias: string): string | null {
  const trimmed = alias.trim();
  if (!trimmed) return 'Nama penerima tidak boleh kosong.';
  if (trimmed.length > MAX_RECIPIENT_ALIAS_LENGTH) {
    return `Nama penerima maksimal ${MAX_RECIPIENT_ALIAS_LENGTH} karakter.`;
  }
  return null;
}

/** Destination account number: 6..20 digits, spaces ignored. */
export function validateAccountNumber(accountNumber: string): string | null {
  const digits = accountNumber.replace(/\s+/g, '');
  if (!/^\d{6,20}$/.test(digits)) {
    return 'Nomor rekening harus berupa 6–20 digit angka.';
  }
  return null;
}

export function validatePin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}
