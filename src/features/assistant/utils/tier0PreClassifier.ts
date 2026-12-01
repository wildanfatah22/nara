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
 * Synchronous (< 5ms) Tier-0 client pre-classifier.
 * Produces an instant optimistic NARA reaction for UX responsiveness and an optional
 * non-authoritative intentHint that Layer 2 Gateway may validate to skip Layer 3 LLM.
 */
export function classifyTier0Command(
  message: string,
  source: 'QUICK_PROMPT' | 'LOCAL_PARSER' = 'LOCAL_PARSER'
): Tier0ClassificationResult {
  const trimmed = message.trim();
  const detected = detectHighLevelIntent(trimmed);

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
