import type { NaraMood, NaraPose, NaraProp } from '@/components';
import type { AssistantIntentType, RewardsWalletData } from '@/services/api/types';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export type NaraDockNudgeAction = 'REWARDS' | 'VOICE' | 'CHAT';

export interface NaraDockNudge {
  text: string;
  action: NaraDockNudgeAction;
  hasAttentionDot: boolean;
}

export interface NaraCompanionSummary {
  greeting: string;
  statusLine: string;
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
 * Resolves the proactive speech bubble above the floating NARA dock.
 * Priority: ready-to-claim quests -> new offered quests -> active quest reminder -> WIB voice tip.
 */
export function resolveDashboardNudge(params: {
  wallet?: RewardsWalletData;
  now?: Date;
}): NaraDockNudge {
  const { wallet, now = new Date() } = params;
  const quests = wallet?.quests ?? [];

  const completedQuests = quests.filter((q) => q.status === 'COMPLETED');
  if (completedQuests.length > 0) {
    return {
      text: `🎉 ${completedQuests.length} Misi siap diklaim (+150 XP)!`,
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

  const activeQuests = quests.filter((q) => q.status === 'ACTIVE');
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

/**
 * Resolves the Home Companion Card summary on the Transaksi tab deterministically.
 */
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
  const completedCount = quests.filter((q) => q.status === 'COMPLETED').length;
  const activeCount = quests.filter((q) => q.status === 'ACTIVE').length;

  if (completedCount > 0) {
    return {
      greeting,
      statusLine: `${completedCount} Misi selesai dan siap diklaim sekarang untuk +150 XP.`,
      mood: 'excited',
      pose: 'celebrating',
      prop: 'coin',
    };
  }

  if (profile) {
    const xpLeft = Math.max(0, profile.nextLevelXp - profile.xp);
    const questHint =
      activeCount > 0 ? `${activeCount} misi aktif` : 'siap bantu transaksi cepat';
    return {
      greeting,
      statusLine: `Lv.${profile.level} · Streak ${profile.streakDays} hari · ${xpLeft} XP ke level berikutnya (${questHint}).`,
      mood: 'encouraging',
      pose: 'waving',
      prop: resolveRpgPropByLevel(profile.level),
    };
  }

  return {
    greeting,
    statusLine: 'Mau transfer cepat, top-up e-wallet, atau cek pengeluaran bulan ini?',
    mood: 'happy',
    pose: 'waving',
    prop: 'coin',
  };
}

/**
 * Contextual follow-up chips shown beneath the latest assistant reply to keep conversation flowing.
 */
export function getFollowUpChipsForIntent(
  intentType?: AssistantIntentType
): readonly NaraFollowUpChip[] {
  switch (intentType) {
    case 'MUTATION_QUERY':
      return [
        {
          id: 'fu_anom',
          label: 'Cek kebocoran bulan ini',
          prompt: 'Kenapa pengeluaran bulan ini bengkak?',
        },
        {
          id: 'fu_wrapped',
          label: 'Buka wondr Wrapped',
          target: 'WRAPPED',
        },
      ];

    case 'SPENDING_ANOMALY':
      return [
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
      ];

    case 'QUEST_PROGRESS':
      return [
        {
          id: 'fu_wallet',
          label: 'Buka Quest & Reward',
          target: 'REWARDS',
        },
        {
          id: 'fu_anom_q',
          label: 'Cek pengeluaran bengkak',
          prompt: 'Kenapa pengeluaran bulan ini bengkak?',
        },
      ];

    case 'OUT_OF_SCOPE':
    case 'GENERAL_HELP':
    case 'CLARIFICATION':
      return [
        {
          id: 'fu_trf',
          label: 'Transfer ke Siti 200rb',
          prompt: 'Transfer ke Siti 200rb',
        },
        {
          id: 'fu_gopay',
          label: 'Isi GoPay 50rb',
          prompt: 'Isi GoPay 50rb',
        },
        {
          id: 'fu_quest',
          label: 'Cek progres quest',
          prompt: 'Cek progres quest aku',
        },
      ];

    case 'TRANSFER_INTENT':
    case 'TOPUP_BILL_INTENT':
      return [
        {
          id: 'fu_quest_after',
          label: 'Cek progres quest',
          prompt: 'Cek progres quest aku',
        },
      ];

    default:
      return [];
  }
}
