import type { NaraMood, NaraPose, NaraProp } from '@/components';
import type {
  AssistantIntentType,
  AssistantPayload,
  RewardsWalletData,
} from '@/services/api/types';
import { MENU_SHORTCUT_REPLY_LIMIT } from './menuShortcuts';
import type { AssistantSuggestions } from './quickPrompts';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export type NaraDockNudgeAction = 'REWARDS' | 'VOICE' | 'CHAT';

export interface NaraDockNudge {
  text: string;
  action: NaraDockNudgeAction;
  hasAttentionDot: boolean;
}

export interface NaraCompanionSummary {
  greeting: string;
  /** One sentence in NARA's own voice (no meta strings). */
  headline: string;
  /** Streak shown as a sticker; null when there is no profile yet. */
  streakDays: number | null;
  activeQuestCount: number;
  mood: NaraMood;
  pose: NaraPose;
  prop: NaraProp;
}

export interface NaraFollowUpChip {
  id: string;
  label: string;
  prompt?: string;
  target?: 'REWARDS' | 'WRAPPED';
}

export function getWibHour(now: Date = new Date()): number {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  return wib.getUTCHours();
}

export function getWibGreeting(now: Date = new Date()): string {
  const hour = getWibHour(now);
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function resolveRpgPropByLevel(level?: number): NaraProp {
  const safeLevel = level ?? 1;
  if (safeLevel >= 5) return 'shield';
  if (safeLevel >= 3) return 'chart';
  return 'coin';
}

/**
 * Speech bubble above the floating NARA dock.
 * Priority: ready-to-claim quests -> new offered quests -> active quest reminder -> WIB voice tip.
 */
export function resolveDashboardNudge(params: {
  wallet?: RewardsWalletData;
  now?: Date;
}): NaraDockNudge {
  const { wallet, now = new Date() } = params;
  const quests = wallet?.quests ?? [];

  const completedQuests = quests.filter((q) => q.claimable);
  if (completedQuests.length > 0) {
    return {
      text: `${completedQuests.length} quest siap diklaim. Ambil hadiahnya!`,
      action: 'REWARDS',
      hasAttentionDot: true,
    };
  }

  const offeredQuests = quests.filter((q) => q.status === 'OFFERED');
  if (offeredQuests.length > 0) {
    return {
      text: `Ada ${offeredQuests.length} misi baru menantimu! Yuk cek`,
      action: 'REWARDS',
      hasAttentionDot: true,
    };
  }

  const activeQuests = quests.filter((q) => q.status === 'ACTIVE' && !q.claimable);
  if (activeQuests.length > 0) {
    return {
      text: `Lagi jalanin ${activeQuests.length} misi sehat nih. Semangat!`,
      action: 'REWARDS',
      hasAttentionDot: false,
    };
  }

  const greeting = getWibGreeting(now);
  return {
    text: `${greeting}! Tahan aku buat perintah suara`,
    action: 'VOICE',
    hasAttentionDot: false,
  };
}

/** Deterministic Home Companion Card summary for the Transaksi tab. */
export function resolveCompanionSummary(params: {
  wallet?: RewardsWalletData;
  displayName?: string;
  now?: Date;
}): NaraCompanionSummary {
  const { wallet, displayName, now = new Date() } = params;
  const greetingBase = getWibGreeting(now);
  const greeting = displayName ? `${greetingBase}, ${displayName}!` : `${greetingBase}!`;

  const profile = wallet?.profile;
  const quests = wallet?.quests ?? [];
  const completedCount = quests.filter((q) => q.claimable).length;
  const activeCount = quests.filter((q) => q.status === 'ACTIVE' && !q.claimable).length;

  const streakDays = profile ? profile.streakDays : null;
  const shared = { greeting, streakDays, activeQuestCount: activeCount };

  if (completedCount > 0) {
    return {
      ...shared,
      headline: `${completedCount} misi selesai. Klaim XP-mu sekarang.`,
      mood: 'excited',
      pose: 'celebrating',
      prop: 'coin',
    };
  }

  if (profile) {
    const xpLeft = Math.max(0, profile.nextLevelXp - profile.xp);
    const nextLevel = profile.level + 1;
    return {
      ...shared,
      headline:
        xpLeft > 0
          ? `${xpLeft} XP lagi, kamu naik ke Lv.${nextLevel}.`
          : `Kamu siap naik ke Lv.${nextLevel}!`,
      mood: 'encouraging',
      pose: 'waving',
      prop: resolveRpgPropByLevel(profile.level),
    };
  }

  return {
    ...shared,
    headline: 'Mau transfer, top-up, atau cek pengeluaran? Bilang aja.',
    mood: 'happy',
    pose: 'waving',
    prop: 'coin',
  };
}

/** Typing this (or tapping the chip) shows every menu NARA can open; see `isMenuListRequest`. */
export const MENU_LIST_PROMPT = 'Menu';

const MENU_CHIP: NaraFollowUpChip = {
  id: 'fu_menu',
  label: 'Lihat semua menu',
  prompt: MENU_LIST_PROMPT,
};

const QUEST_CHIP: NaraFollowUpChip = {
  id: 'fu_quest',
  label: 'Cek progres quest',
  prompt: 'Cek progres quest aku',
};

/** The user's own recipient / e-wallet; a chip is skipped when they have none. */
function actionChips(suggestions?: AssistantSuggestions): NaraFollowUpChip[] {
  const chips: NaraFollowUpChip[] = [];
  const transferPrompt = suggestions?.transferPrompts[0];
  if (transferPrompt) {
    chips.push({ id: 'fu_trf', label: transferPrompt, prompt: transferPrompt });
  }
  if (suggestions?.topupPrompt) {
    chips.push({ id: 'fu_topup', label: suggestions.topupPrompt, prompt: suggestions.topupPrompt });
  }
  return chips;
}

/**
 * Follow-up chips under the latest assistant reply, picked from its context. Every reply except
 * a pending recipient choice offers "Lihat semua menu", so the user always has a next step.
 */
export function getFollowUpChipsForIntent(
  intentType?: AssistantIntentType,
  suggestions?: AssistantSuggestions,
  payload?: AssistantPayload | null
): readonly NaraFollowUpChip[] {
  switch (intentType) {
    case 'MUTATION_QUERY':
      return [
        {
          id: 'fu_prev_month',
          label: 'Kalau bulan lalu?',
          prompt: 'Kalau bulan lalu?',
        },
        {
          id: 'fu_top_spend',
          label: 'Pos terbesar bulan ini',
          prompt: 'Pos pengeluaran terbesar bulan ini apa aja?',
        },
        {
          id: 'fu_anom',
          label: 'Cek kebocoran bulan ini',
          prompt: 'Kenapa pengeluaran bulan ini bengkak?',
        },
        MENU_CHIP,
      ];

    case 'SPENDING_ANOMALY':
      return [
        {
          id: 'fu_top_spend_anom',
          label: 'Pos terbesar bulan ini',
          prompt: 'Pos pengeluaran terbesar bulan ini apa aja?',
        },
        {
          id: 'fu_rewards',
          label: 'Lihat semua Misi Hemat',
          target: 'REWARDS',
        },
        {
          id: 'fu_food',
          label: 'Total jajan makan bulan ini',
          prompt: 'Bulan ini habis berapa buat makan?',
        },
        MENU_CHIP,
      ];

    case 'QUEST_PROGRESS':
      return [
        {
          id: 'fu_quest_coach',
          label: 'Quest terdekat & sisa XP',
          prompt: 'Quest mana yang paling dekat selesai dan kurang berapa XP lagi?',
        },
        {
          id: 'fu_wallet',
          label: 'Buka Quest & Reward',
          target: 'REWARDS',
        },
        MENU_CHIP,
      ];

    case 'OUT_OF_SCOPE':
    case 'GENERAL_HELP':
    case 'CLARIFICATION':
      return [
        ...actionChips(suggestions),
        {
          id: 'fu_faq_nara',
          label: 'Info fitur wondr & BNI',
          prompt: 'Apa saja fitur NARA?',
        },
        QUEST_CHIP,
        MENU_CHIP,
      ];

    case 'NAVIGATION': {
      // Under the full menu list the menu chip would point at itself.
      const isFullList =
        payload?.kind === 'NAVIGATION' && payload.shortcuts.length > MENU_SHORTCUT_REPLY_LIMIT;
      return isFullList
        ? [...actionChips(suggestions), QUEST_CHIP]
        : [
            ...actionChips(suggestions),
            {
              id: 'fu_faq_bifast',
              label: 'Biaya transfer BI-FAST?',
              prompt: 'Biaya transfer BI-FAST di wondr berapa?',
            },
            MENU_CHIP,
          ];
    }

    case 'TRANSFER_INTENT':
    case 'TOPUP_BILL_INTENT':
      return [{ ...QUEST_CHIP, id: 'fu_quest_after' }, MENU_CHIP];

    // The user still has to pick a recipient on the card.
    case 'DISAMBIGUATION':
      return [];

    default:
      return [MENU_CHIP];
  }
}
