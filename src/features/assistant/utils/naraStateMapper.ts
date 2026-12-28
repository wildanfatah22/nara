import type { NaraMood, NaraPose, NaraProp } from '@/components';
import type { AssistantIntentType, AssistantPayload } from '@/services/api/types';
import { MENU_SHORTCUT_REPLY_LIMIT } from './menuShortcuts';

export interface NaraReaction {
  mood: NaraMood;
  pose: NaraPose;
  prop: NaraProp;
  captionHint: string;
}

export type NaraScreenContext =
  | 'dashboard_fab'
  | 'coachmark'
  | 'insight_highlight'
  | 'wrapped_banner'
  | 'wrapped_celebrate'
  | 'rewards_celebrate'
  | 'privacy_vault'
  | 'profile_rpg';

/**
 * Deterministic AssistantPayload + UI flags -> NARA mood/pose/prop. Per Character Style Guide
 * pages 6 and 8: financial/security flows use happy, calm or confident; warnings/errors use gentle concerned.
 */
export function mapAssistantPayloadToNara(
  payload: AssistantPayload | null | undefined,
  options?: { isThinking?: boolean; isVoiceRecording?: boolean; intentType?: AssistantIntentType }
): NaraReaction {
  if (options?.isThinking) {
    return {
      mood: 'thinking',
      pose: 'standing',
      prop: 'none',
      captionHint: 'NARA sedang berpikir...',
    };
  }

  if (options?.isVoiceRecording) {
    return {
      mood: 'curious',
      pose: 'standing',
      prop: 'none',
      captionHint: 'NARA lagi menyimak...',
    };
  }

  if (!payload) {
    if (options?.intentType === 'OUT_OF_SCOPE') {
      return {
        mood: 'calm',
        pose: 'standing',
        prop: 'none',
        captionHint: 'Topik di luar layanan perbankan NARA',
      };
    }
    if (options?.intentType === 'CLARIFICATION') {
      return {
        mood: 'calm',
        pose: 'standing',
        prop: 'none',
        captionHint: 'NARA siap bantu luruskan',
      };
    }
    return {
      mood: 'happy',
      pose: 'standing',
      prop: 'none',
      captionHint: 'NARA siap menemani',
    };
  }

  switch (payload.kind) {
    case 'TRANSFER_INTENT':
      if (payload.isExtremeAmount) {
        return {
          mood: 'concerned',
          pose: 'standing',
          prop: 'none',
          captionHint: 'Nominal lebih besar dari biasanya, cek lagi ya',
        };
      }
      return {
        mood: 'confident',
        pose: 'pointing',
        prop: 'none',
        captionHint: 'Draf transfer siap kamu cek',
      };

    case 'TOPUP_BILL_INTENT':
      return {
        mood: 'confident',
        pose: 'holding',
        prop: 'card',
        captionHint: 'Draf siap lanjut ke konfirmasi',
      };

    case 'TOPUP_BILL_MULTI':
      return {
        mood: 'curious',
        pose: 'pointing',
        prop: 'none',
        captionHint: 'Pilih layanan yang ingin dibayar',
      };

    case 'DISAMBIGUATION':
      return {
        mood: 'curious',
        pose: 'standing',
        prop: 'none',
        captionHint: 'Bantu aku pastikan penerimanya ya',
      };

    case 'NOT_FOUND':
      return {
        mood: 'concerned',
        pose: 'standing',
        prop: 'none',
        captionHint: 'Nama belum ada di daftar tersimpan',
      };

    case 'INSUFFICIENT_BALANCE':
      return {
        mood: 'concerned',
        pose: 'pointing',
        prop: 'none',
        captionHint: 'Saldo kurang, yuk coba sumber dana lain',
      };

    case 'MUTATION_QUERY':
      return {
        mood: 'confident',
        pose: 'explaining',
        prop: 'chart',
        captionHint: 'Ini rincian pengeluaranmu',
      };

    case 'SPENDING_ANOMALY':
      return {
        mood: 'surprised',
        pose: 'explaining',
        prop: 'chart',
        captionHint: 'Ada kenaikan belanja bulan ini',
      };

    case 'SPLIT_BILL_INTENT':
      return {
        mood: 'encouraging',
        pose: 'holding',
        prop: 'coin',
        captionHint: 'Patungan rapi, tinggal bagikan',
      };

    case 'RECURRING_INTENT':
      return {
        mood: 'calm',
        pose: 'walking',
        prop: 'none',
        captionHint: 'Jadwal rutin siap dijaga',
      };

    case 'QUEST_PROGRESS':
      return {
        mood: 'encouraging',
        pose: 'walking',
        prop: 'none',
        captionHint: 'Sedikit lagi targetmu tercapai!',
      };

    case 'NAVIGATION':
      return {
        mood: 'happy',
        pose: 'pointing',
        prop: 'none',
        captionHint:
          payload.shortcuts.length > MENU_SHORTCUT_REPLY_LIMIT
            ? 'Mau buka menu yang mana?'
            : 'Ini menu yang kamu cari',
      };
  }
}

const SCREEN_CONTEXT_MAP: Record<NaraScreenContext, NaraReaction> = {
  dashboard_fab: {
    mood: 'happy',
    pose: 'standing',
    prop: 'none',
    captionHint: 'Tanya NARA',
  },
  coachmark: {
    mood: 'encouraging',
    pose: 'pointing',
    prop: 'none',
    captionHint: 'Cek badge & Wrapped-mu',
  },
  insight_highlight: {
    mood: 'confident',
    pose: 'explaining',
    prop: 'chart',
    captionHint: 'Ringkasan insight bulan ini',
  },
  wrapped_banner: {
    mood: 'excited',
    pose: 'flying',
    prop: 'none',
    captionHint: 'Kilas balik finansialmu siap!',
  },
  wrapped_celebrate: {
    mood: 'excited',
    pose: 'celebrating',
    prop: 'none',
    captionHint: 'Perjalanan hebat bulan ini!',
  },
  rewards_celebrate: {
    mood: 'excited',
    pose: 'celebrating',
    prop: 'coin',
    captionHint: 'Target tercapai!',
  },
  privacy_vault: {
    mood: 'calm',
    pose: 'standing',
    prop: 'shield',
    captionHint: 'Data pribadimu selalu dalam kendalimu',
  },
  profile_rpg: {
    mood: 'encouraging',
    pose: 'walking',
    prop: 'none',
    captionHint: 'Terus melangkah capai tujuanmu',
  },
};

export function getNaraReactionForScreen(context: NaraScreenContext): NaraReaction {
  return SCREEN_CONTEXT_MAP[context];
}
