const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export const MONTH_NAMES_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const MONTH_NAMES_SHORT_ID = [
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

function toWibShiftedDate(date: Date = new Date()): Date {
  return new Date(date.getTime() + WIB_OFFSET_MS);
}

/**
 * Returns today's date in Asia/Jakarta (WIB) as "YYYY-MM-DD".
 */
export function getCurrentWibDateIso(now: Date = new Date()): string {
  const wib = toWibShiftedDate(now);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const d = String(wib.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the date `daysAgo` days before `now` in WIB as "YYYY-MM-DD".
 */
export function getDaysAgoWibIso(daysAgo: number, now: Date = new Date()): string {
  const target = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return getCurrentWibDateIso(target);
}

/**
 * Returns the current year and 0-indexed month in WIB.
 */
export function getCurrentWibYearMonth(now: Date = new Date()): { year: number; monthIndex: number } {
  const wib = toWibShiftedDate(now);
  return {
    year: wib.getUTCFullYear(),
    monthIndex: wib.getUTCMonth(),
  };
}

/**
 * Returns the current period key in WIB as "YYYY-MM".
 */
export function getCurrentWibPeriodYm(now: Date = new Date()): string {
  const { year, monthIndex } = getCurrentWibYearMonth(now);
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

/**
 * Returns the active default period: real WIB month in Live mode, or '2026-11' for deterministic Mock fixture mode.
 */
export function getDefaultActivePeriod(useMockApi: boolean, now: Date = new Date()): string {
  return useMockApi ? '2026-11' : getCurrentWibPeriodYm(now);
}

/**
 * Shifts a "YYYY-MM" key by `deltaMonths` (positive or negative).
 */
export function shiftPeriodYm(ym: string, deltaMonths: number): string {
  const [yRaw, mRaw] = ym.split('-').map(Number);
  const baseYear = Number.isFinite(yRaw) ? yRaw : 2026;
  const baseMonthIdx = Number.isFinite(mRaw) ? mRaw - 1 : 0;
  const dt = new Date(Date.UTC(baseYear, baseMonthIdx + deltaMonths, 1));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Generates an ascending list of `count` period keys ending at `anchorYm`.
 */
export function getRecentPeriods(anchorYm: string, count = 6): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    result.push(shiftPeriodYm(anchorYm, -i));
  }
  return result;
}

/**
 * Generates month filter pills ending at `anchorYm`, e.g. [{ key: '2026-07', label: 'Jul' }, ..., { key: '2026-12', label: 'Des' }].
 */
export function getRecentMonthPills(
  anchorYm: string,
  count = 6
): { key: string; label: string }[] {
  return getRecentPeriods(anchorYm, count).map((key) => {
    const monthNum = Number(key.split('-')[1]);
    const label = MONTH_NAMES_SHORT_ID[monthNum - 1] ?? key;
    return { key, label };
  });
}

/**
 * Formats "YYYY-MM" into "Desember 2026".
 */
export function formatPeriodMonthYear(ym: string): string {
  const [yRaw, mRaw] = ym.split('-');
  const monthIdx = Number(mRaw) - 1;
  const monthName = MONTH_NAMES_FULL_ID[monthIdx] ?? mRaw;
  return `${monthName} ${yRaw}`;
}

/**
 * Formats "YYYY-MM" into "Des 2026".
 */
export function formatShortPeriodMonthYear(ym: string): string {
  const [yRaw, mRaw] = ym.split('-');
  const monthIdx = Number(mRaw) - 1;
  const monthName = MONTH_NAMES_SHORT_ID[monthIdx] ?? mRaw;
  return `${monthName} ${yRaw}`;
}

/**
 * Formats a Date into "2 Des 2026 · 11:50 WIB" or "2 Des 2026".
 */
export function formatWibDateLabel(now: Date = new Date(), includeTime = true): string {
  const wib = toWibShiftedDate(now);
  const d = wib.getUTCDate();
  const mon = MONTH_NAMES_SHORT_ID[wib.getUTCMonth()] ?? 'Jan';
  const y = wib.getUTCFullYear();
  if (!includeTime) {
    return `${d} ${mon} ${y}`;
  }
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${d} ${mon} ${y} · ${hh}:${mm} WIB`;
}
