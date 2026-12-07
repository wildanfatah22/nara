import type { WondrWrappedData } from '@/services/api/types';
import { formatIDR, formatPercentage, formatThousandsID } from '@/utils/formatters';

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

/** Slide keys a share card can be built for (mirrors `WRAPPED_SLIDE_KEYS`). */
export type ShareCardSlideKey =
  | 'intro'
  | 'activity'
  | 'category'
  | 'peak'
  | 'partner'
  | 'top'
  | 'rpg'
  | 'share';

export interface ShareCardListItem {
  rank: number;
  label: string;
  detail: string;
}

/** View-model for one 9:16 story card image. */
export interface ShareCardContent {
  /** Small all-caps label in the accent color. */
  kicker: string;
  /** Headline above the hero. */
  title: string;
  /** The big statement: a number ("42") or short text ("Lv.4"). */
  hero: string;
  /** `number` renders huge; `text` renders as a large title so long words still fit. */
  heroKind: 'number' | 'text';
  /** Small text right under the hero ("transaksi", "pengeluaran"). */
  heroCaption?: string;
  /** Supporting lines under the hero. */
  lines: string[];
  /** Optional ranked list (top slide). */
  list?: ShareCardListItem[];
}

const HIDDEN_PARTNER = 'Partner rahasia';
const HIDDEN_LABEL = 'Disembunyikan';
const HIDDEN_NOTE = 'Nominal & nama disembunyikan demi privasi';

/**
 * Builds the text of a shareable story card for one slide. With `hideSensitive` (UU PDP default)
 * the card never contains a Rupiah amount, the partner name or the merchant name. The user's own
 * name is never printed. Every number comes straight from `data`.
 */
export function buildShareCardContent(
  slideKey: ShareCardSlideKey,
  data: WondrWrappedData,
  hideSensitive: boolean
): ShareCardContent {
  const privacyLines = hideSensitive ? [HIDDEN_NOTE] : [];

  switch (slideKey) {
    case 'intro':
      return {
        kicker: 'wondr Wrapped',
        title: 'Kilas Finansial',
        hero: data.periodLabel,
        heroKind: 'text',
        lines: [
          `${formatThousandsID(data.totalTransactionsCount)} transaksi · ${formatThousandsID(data.activeDaysCount)} hari aktif`,
          'Setiap transaksi punya ritme dan cerita.',
        ],
      };

    case 'activity':
      return {
        kicker: 'Aktivitas',
        title: getActivityReaction(data.totalTransactionsCount),
        hero: formatThousandsID(data.totalTransactionsCount),
        heroKind: 'number',
        heroCaption: 'transaksi bulan ini',
        lines: [`Aktif bertransaksi ${formatThousandsID(data.activeDaysCount)} hari`],
      };

    case 'category':
      return {
        kicker: 'Kategori #1',
        title: data.topCategory.name,
        hero: formatPercentage(data.topCategory.sharePct),
        heroKind: 'number',
        heroCaption: 'dari total pengeluaran',
        lines: hideSensitive
          ? [`${formatThousandsID(data.topCategory.transactionCount)} transaksi`, ...privacyLines]
          : [
              `${formatIDR(data.topCategory.totalAmount)} · ${formatThousandsID(data.topCategory.transactionCount)} transaksi`,
              `Merchant andalan: ${data.topMerchant.name} (${formatThousandsID(data.topMerchant.visitCount)}×)`,
            ],
      };

    case 'peak':
      return {
        kicker: 'Jam Andalan',
        title: data.peakHourPattern.headline,
        hero: formatPercentage(data.peakHourPattern.sharePct),
        heroKind: 'number',
        heroCaption: 'transaksi terjadi di jam ini',
        lines: [data.peakHourPattern.windowLabel],
      };

    case 'partner':
      return {
        kicker: 'Partner Transfer',
        title: hideSensitive ? HIDDEN_PARTNER : data.topPartner.name,
        hero: `${formatThousandsID(data.topPartner.interactionCount)}×`,
        heroKind: 'number',
        heroCaption: 'transfer bulan ini',
        lines: hideSensitive
          ? privacyLines
          : [`Total ${formatIDR(data.topPartner.totalAmount)} · ${data.topPartner.bankName}`],
      };

    case 'top':
      return {
        kicker: 'Top Kamu',
        title: 'Top kamu bulan ini',
        hero: data.periodLabel,
        heroKind: 'text',
        lines: privacyLines,
        list: buildTopList(data).map((item) => ({
          rank: item.rank,
          label: hideSensitive && item.rank > 1 ? HIDDEN_LABEL : item.label,
          detail: `${item.typeLabel} · ${item.detail}`,
        })),
      };

    case 'rpg':
      return {
        kicker: 'Level RPG',
        title: data.rpgSummary.financialClassTitle,
        hero: `Lv.${data.rpgSummary.level}`,
        heroKind: 'number',
        lines: hideSensitive
          ? [
              `Badge terbuka ${data.rpgSummary.unlockedBadgesCount}/${data.rpgSummary.totalBadgesCount}`,
              ...privacyLines,
            ]
          : [
              `Badge terbuka ${data.rpgSummary.unlockedBadgesCount}/${data.rpgSummary.totalBadgesCount}`,
              `Hemat voucher ${formatIDR(data.rpgSummary.totalVoucherSaved)}`,
            ],
      };

    case 'share':
    default:
      return {
        kicker: 'Ringkasan',
        title: data.rpgSummary.financialClassTitle,
        hero: `Lv.${data.rpgSummary.level}`,
        heroKind: 'number',
        lines: [],
        list: [
          {
            rank: 1,
            label: `${formatThousandsID(data.totalTransactionsCount)} transaksi`,
            detail: `${formatThousandsID(data.activeDaysCount)} hari aktif`,
          },
          {
            rank: 2,
            label: data.topCategory.name,
            detail: hideSensitive
              ? `Kategori #1 · ${formatPercentage(data.topCategory.sharePct)}`
              : `Kategori #1 · ${formatIDR(data.topCategory.totalAmount)}`,
          },
          {
            rank: 3,
            label: data.peakHourPattern.windowLabel,
            detail: 'Jam andalan',
          },
          {
            rank: 4,
            label: `${data.rpgSummary.unlockedBadgesCount}/${data.rpgSummary.totalBadgesCount} badge`,
            detail: hideSensitive
              ? 'Badge terbuka'
              : `Hemat voucher ${formatIDR(data.rpgSummary.totalVoucherSaved)}`,
          },
        ],
      };
  }
}

/** Every visible string on a card, for privacy assertions and accessibility labels. */
export function flattenShareCardText(content: ShareCardContent): string {
  const listText = (content.list ?? []).map((item) => `${item.label} ${item.detail}`);
  return [content.kicker, content.title, content.hero, content.heroCaption ?? '', ...content.lines, ...listText]
    .filter(Boolean)
    .join(' · ');
}

/** Cubic ease-out for count-up animations. `t` is clamped to 0..1. */
export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}
