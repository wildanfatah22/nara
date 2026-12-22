/** Rupiah, date and name formatters following wondr by BNI copywriting. */

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

/**
 * Formats integer rupiah with dot thousands separators, e.g. 500000 -> "500.000".
 */
export function formatThousandsID(value: number): string {
  const absInt = Math.trunc(Math.abs(Number.isFinite(value) ? value : 0));
  return absInt.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Formats currency without space after Rp, e.g. 500000 -> "Rp500.000", -4593277 -> "-Rp4.593.277".
 */
export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.trunc(amount) : 0;
  const formatted = formatThousandsID(safe);
  return safe < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

/**
 * Formats currency for large nominal input display (with space), e.g. 500000 -> "Rp 500.000".
 */
export function formatIDRInput(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.trunc(amount)) : 0;
  return `Rp ${formatThousandsID(safe)}`;
}

/**
 * Formats signed development/growth value, e.g. 1982 -> "+Rp1.982", -500 -> "-Rp500".
 */
export function formatSignedIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.trunc(amount) : 0;
  const formatted = formatThousandsID(safe);
  if (safe > 0) return `+Rp${formatted}`;
  if (safe < 0) return `-Rp${formatted}`;
  return 'Rp0';
}

/** Hidden-balance placeholder, as in the wondr UI. */
export function formatIDRMasked(): string {
  return 'Rp********';
}

/**
 * Formats percentage using Indonesian comma decimal separator, e.g. 75.5 -> "75,5%".
 */
export function formatPercentage(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals).replace('.', ',')}%`;
}

/**
 * Masks an account number keeping only the last 3 digits, e.g. "1000000001" -> "******001".
 */
export function maskAccountNumber(accountNumber: string): string {
  const cleaned = accountNumber.trim();
  if (cleaned.length <= 3) return cleaned;
  return `******${cleaned.slice(-3)}`;
}

/**
 * Formats a Date or ISO string into WIB receipt timestamp: "26 Nov 2026 · 22:50:17 WIB".
 */
export function formatWIBTimestamp(input: Date | string): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '';

  // Shift to UTC+7 (WIB) by hand so the device time zone never changes the output.
  const wibMs = date.getTime() + 7 * 60 * 60 * 1000;
  const wib = new Date(wibMs);

  const day = wib.getUTCDate();
  const month = MONTHS_ID[wib.getUTCMonth()];
  const year = wib.getUTCFullYear();
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  const ss = String(wib.getUTCSeconds()).padStart(2, '0');

  return `${day} ${month} ${year} · ${hh}:${mm}:${ss} WIB`;
}

/**
 * Formats an ISO timestamp as a WIB clock time, e.g. "2026-12-07T14:05:00+07:00" -> "14.05 WIB".
 */
export function formatWIBClock(input: Date | string): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '';
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${hh}.${mm} WIB`;
}

/** Up to 2 uppercase initials, e.g. "Siti Aminah" -> "SA", "Budi" -> "BU", "" -> "?". */
export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
