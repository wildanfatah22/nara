import type { NaraMood } from '@/components';
import type { AssistantClientIntentHint } from '@/services/api/types';
import {
  detectHighLevelIntent,
  extractRecipientQuery,
  parseIndonesianAmount,
  parseMutationCriteria,
} from './assistantParser';

export interface OptimisticNaraThinking {
  mood: NaraMood;
  captionHint: string;
}

export interface Tier0ClassificationResult {
  intentHint?: AssistantClientIntentHint;
  optimisticReaction: OptimisticNaraThinking;
}

/**
 * Messages the backend answers with a fixed reply and never turns into a draft (ConversationEdgeCases
 * FIXED_REPLY_RULES): PIN typed in chat, gambling/pinjol, game top-up, asking for money, own-account
 * transfers, and sending things that are not money. NARA must not look like it is preparing a transfer.
 * shortcut: copied by hand from nara-services ConversationEdgeCases; re-sync when those rules change.
 */
const FIXED_REPLY_PATTERNS: readonly RegExp[] = [
  /\bpin(?:ku|nya)?\b\D{0,15}\b\d{4,8}\b/u,
  /\b(?:judi|judol|togel|kasino|casino|taruhan|betting|slot\s*(?:gacor|online|\d+)|deposit\s+slot|bandar\s+(?:togel|judi|bola)|pinjol|pinjaman\s+online)\b/u,
  /\b(?:top\s*-?up|isi|beli)\s+(?:game|ml|mlbb|ff|free\s*fire|pubg|genshin|valorant|roblox)\b|\b(?:beli\s+)?diamond\s+(?:ml|mlbb|ff)\b/u,
  /\bminta\s+(?:uang|duit|dana|kiriman|transferan)\b|\bminta\s+(?:transfer|tf|kirim)\w*\s+dari\b|\btagih(?:in|kan)?\b/u,
  /\b(?:transfer|kirim|tf|trf|pindah)\w*\b.*\bke\s+(?:rekening|rek|tabungan|akun)(?:ku\b|\s+(?:sendiri|saya|aku|gue|gw|pribadi)\b)/u,
  /\b(?:transfer(?:in|kan)?|kirim(?:in|kan)?|ngirim(?:in)?|tf(?:in|kan)?|trf)\s+(?:(?:dong|aja|ya|deh)\s+)?(?:salam|pesan|chat|doa|kabar|foto|video|file|dokumen|data|lokasi|email|link|stiker|lagu|undangan|energi|ilmu|pemain)(?:nya|ku)?\b/u,
];

export function isFixedReplyMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return FIXED_REPLY_PATTERNS.some((pattern) => pattern.test(lower));
}

/**
 * Synchronous (< 5 ms) Tier-0 client pre-classifier. Returns an instant optimistic NARA reaction
 * and an optional, non-authoritative intentHint the Layer 2 gateway may validate to skip the Layer 3 LLM.
 */
export function classifyTier0Command(
  message: string,
  source: 'QUICK_PROMPT' | 'LOCAL_PARSER' = 'LOCAL_PARSER'
): Tier0ClassificationResult {
  const trimmed = message.trim();
  const detected = isFixedReplyMessage(trimmed) ? 'UNKNOWN' : detectHighLevelIntent(trimmed);

  switch (detected) {
    case 'TRANSFER': {
      const amount = parseIndonesianAmount(trimmed);
      const recipientHint = extractRecipientQuery(trimmed);
      const confidence = amount && recipientHint ? 'HIGH' : 'MEDIUM';
      const targetSuffix = recipientHint ? ` untuk ${recipientHint}` : '';

      return {
        intentHint: {
          tier0Action: 'TRANSFER',
          extractedAmount: amount,
          recipientHint,
          confidence,
          source,
        },
        optimisticReaction: {
          mood: 'confident',
          captionHint: `Menyiapkan draf transfer${targetSuffix}...`,
        },
      };
    }

    case 'TOPUP_BILL': {
      const amount = parseIndonesianAmount(trimmed);
      return {
        intentHint: {
          tier0Action: 'TOPUP_BILL',
          extractedAmount: amount,
          confidence: source === 'QUICK_PROMPT' || amount ? 'HIGH' : 'MEDIUM',
          source,
        },
        optimisticReaction: {
          mood: 'confident',
          captionHint: 'Menyiapkan draf top-up & tagihanmu...',
        },
      };
    }

    case 'MUTATION_QUERY': {
      const criteria = parseMutationCriteria(trimmed);
      return {
        intentHint: {
          tier0Action: 'MUTATION_QUERY',
          confidence: 'HIGH',
          source,
        },
        optimisticReaction: {
          mood: 'thinking',
          captionHint: `Menghitung catatan ${criteria.categoryLabel.toLowerCase()}...`,
        },
      };
    }

    case 'SPENDING_ANOMALY':
      return {
        intentHint: {
          tier0Action: 'SPENDING_ANOMALY',
          confidence: 'HIGH',
          source,
        },
        optimisticReaction: {
          mood: 'thinking',
          captionHint: 'Mengecek perbandingan pengeluaranmu...',
        },
      };

    case 'QUEST_PROGRESS':
      return {
        intentHint: {
          tier0Action: 'QUEST_PROGRESS',
          confidence: 'HIGH',
          source,
        },
        optimisticReaction: {
          mood: 'encouraging',
          captionHint: 'Mengambil progres quest & rewardmu...',
        },
      };

    case 'SPLIT_BILL':
      return {
        intentHint: {
          tier0Action: 'SPLIT_BILL',
          confidence: source === 'QUICK_PROMPT' ? 'HIGH' : 'MEDIUM',
          source,
        },
        optimisticReaction: {
          mood: 'encouraging',
          captionHint: 'Menghitung pembagian split bill...',
        },
      };

    case 'RECURRING': {
      const amount = parseIndonesianAmount(trimmed);
      return {
        intentHint: {
          tier0Action: 'RECURRING',
          extractedAmount: amount,
          confidence: source === 'QUICK_PROMPT' || amount ? 'HIGH' : 'MEDIUM',
          source,
        },
        optimisticReaction: {
          mood: 'calm',
          captionHint: 'Menyiapkan draf jadwal rutin...',
        },
      };
    }

    case 'UNKNOWN':
    default:
      return {
        optimisticReaction: {
          mood: 'thinking',
          captionHint: 'NARA sedang berpikir...',
        },
      };
  }
}
