import type { WondrWrappedData } from '@/services/api/types';
import { formatIDR, formatPercentage } from '@/utils/formatters';

/**
 * Presentation-only helpers for wondr Wrapped. Every number shown comes straight from
 * `WondrWrappedData` (computed deterministically server-side / by the mock SQL-equivalent);
 * nothing here calculates financial figures.
 */

/** Story beats: 0 = question, 1 = number/answer reveal, 2 = supporting copy + CTA. */
export type StoryBeat = 0 | 1 | 2;

export const BEAT_REVEAL_MS = 900;
export const BEAT_DETAIL_MS = 1800;

export function getBeatForElapsed(elapsedMs: number): StoryBeat {
  if (elapsedMs >= BEAT_DETAIL_MS) return 2;
  if (elapsedMs >= BEAT_REVEAL_MS) return 1;
  return 0;
}

/** Fixed copy tiers for the activity slide (purely cosmetic reaction word). */
export function getActivityReaction(transactionCount: number): string {
  if (transactionCount >= 60) return 'Luar biasa!';
  if (transactionCount >= 30) return 'Mantap!';
  if (transactionCount >= 10) return 'Lumayan aktif!';
  return 'Baru mulai!';
}

export interface WrappedTopItem {
  rank: number;
  typeLabel: string;
  label: string;
  detail: string;
}

/** "Top kamu bulan ini": category, merchant and partner ranked as shown in the story. */
export function buildTopList(data: WondrWrappedData): WrappedTopItem[] {
  return [
    {
      rank: 1,
      typeLabel: 'Kategori',
      label: data.topCategory.name,
      detail: `${formatPercentage(data.topCategory.sharePct)} pengeluaran`,
    },
    {
      rank: 2,
      typeLabel: 'Merchant',
      label: data.topMerchant.name,
      detail: `${data.topMerchant.visitCount}× transaksi`,
    },
    {
      rank: 3,
      typeLabel: 'Partner transfer',
      label: data.topPartner.name,
      detail: `${data.topPartner.interactionCount}× transfer`,
    },
  ];
}

/**
 * Share text. With `hideSensitive` (UU PDP default) no Rupiah amount and no partner/merchant
 * name may appear.
 */
export function buildWrappedShareLines(
  data: WondrWrappedData,
  hideSensitive: boolean
): string[] {
  if (hideSensitive) {
    return [
      `Kilas Finansial wondr Wrapped — ${data.periodLabel}`,
      `Class RPG: ${data.rpgSummary.financialClassTitle} (Lv.${data.rpgSummary.level})`,
      `Aktivitas: ${data.totalTransactionsCount} transaksi di ${data.activeDaysCount} hari aktif`,
      `Fokus Kategori #1: ${data.topCategory.name} (${formatPercentage(data.topCategory.sharePct)})`,
      `Pola Waktu Andalan: ${data.peakHourPattern.windowLabel}`,
      `Badge Terbuka: ${data.rpgSummary.unlockedBadgesCount}/${data.rpgSummary.totalBadgesCount}`,
      '(Nominal disembunyikan demi privasi)',
    ];
  }

  return [
    `Kilas Finansial wondr Wrapped — ${data.periodLabel}`,
    `Class RPG: ${data.rpgSummary.financialClassTitle} (Lv.${data.rpgSummary.level})`,
    `Kategori #1: ${data.topCategory.name} (${formatIDR(data.topCategory.totalAmount)})`,
    `Merchant Andalan: ${data.topMerchant.name} (${data.topMerchant.visitCount}x)`,
    `Penghematan Voucher QRIS: ${formatIDR(data.rpgSummary.totalVoucherSaved)}`,
  ];
}

/** Cubic ease-out for count-up animations. `t` is clamped to 0..1. */
export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}
