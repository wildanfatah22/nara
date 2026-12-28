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
  /\b(?:ganti|ubah|reset|lupa|buka\s+blokir)\s+pin\b|\bpin(?:ku|nya)?\s+(?:ke|ter)?(?:blokir|kunci|kekunci)\b/u,
  /\b(?:judi|judol|togel|kasino|casino|taruhan|betting|slot\s*(?:gacor|online|\d+)|deposit\s+slot|bandar\s+(?:togel|judi|bola)|pinjol|pinjaman\s+online)\b/u,
  /\b(?:top\s*-?up|isi|beli)\s+(?:game|ml|mlbb|ff|free\s*fire|pubg|genshin|valorant|roblox)\b|\b(?:beli\s+)?diamond\s+(?:ml|mlbb|ff)\b/u,
  /\bminta\s+(?:uang|duit|dana|kiriman|transferan)\b|\bminta\s+(?:transfer|tf|kirim)\w*\s+dari\b|\btagih(?:in|kan)?\b/u,
  /\b(?:transfer|kirim|ngirim|tf|trf)\w*\b.*\bke\s+(?:no(?:mor)?\.?\s+)?(?:rek(?:ening)?\.?\s+|hp\s+)?\d{6,}\b/u,
  /\b(?:transfer|kirim|tf|trf|pindah)\w*\b.*\bke\s+(?:rekening|rek|tabungan|akun)(?:ku\b|\s+(?:sendiri|saya|aku|gue|gw|pribadi)\b)/u,
  /\b(?:transfer(?:in|kan)?|kirim(?:in|kan)?|ngirim(?:in)?|tf(?:in|kan)?|trf)\s+(?:(?:dong|aja|ya|deh)\s+)?(?:salam|pesan|chat|doa|kabar|foto|video|file|dokumen|data|lokasi|email|link|stiker|lagu|undangan|energi|ilmu|pemain)(?:nya|ku)?\b/u,
];

const FAQ_PRODUCT_PATTERN =
  /\b(?:taplus|deposito|giro|dplk|simponi|bi\s*-?fast|bifast|privacy\s+vault|bni\s+call|1500046|wondr\s+wrapped|wondr\s+poin|healthy\s+xp|tapcash|virtual\s+account)\b/iu;
const EDUCATIONAL_QUESTION_PATTERN =
  /\b(?:apa\s+(?:itu|sih|saja|aja)|bedanya|perbedaan|biaya|tarif|limit|syarat|cara(?:nya)?|info(?:rmasi)?|jelas(?:in|kan)|tentang)\b/iu;
const SAVINGS_SIMULATION_PATTERN =
  /\b(?:nabung|menabung|sisih(?:in|kan)|kumpul(?:in|kan)|target\s+tabungan|simulasi\s+tabungan)\b/iu;
const REPEAT_INTENT_PATTERN =
  /\b(?:ulangi|ulangin|repeat|(?:sama\s+)?(?:kayak|kaya|seperti)\s+(?:terakhir|kemarin|kemaren|biasa|sebelumnya)|(?:transfer|kiriman|top\s*-?up|isi\s+ulang)\s+terakhir)\b/iu;
const CONVERSATIONAL_REPAIR_PATTERN =
  /^\W*(?:(?:kenapa\s+)?kok\s+(?:gitu+\w*|ngaco+\w*|salah(?:\s+terus)?)|(?:ga+k?|nggak|tidak)\s+nyambung|bukan\s+(?:itu|gitu)(?:\s+maksud\w*)?|(?:gak|ga|nggak)\s+(?:paham|ngerti))\W*$/iu;
const ACTIONABLE_BANKING_PATTERN =
  /\b(?:transfer(?:in|kan)?|kirim(?:in|kan)?|ngirim(?:in)?|tf(?:in|kan)?|trf(?:in)?|top\s*-?up|isi\s+(?:saldo|ulang|go\s?pay|ovo|link\s?aja|e-?wallet)|go\s?pay|ovo|link\s?aja|e-?wallet|ewallet|mutasi|riwayat|pengeluaran\w*|pemasukan\w*|transaksi|saldo|rekening|tabungan|bengkak|boros|lonjakan|anomali|quest|misi|badge|lencana|voucher|reward|hadiah|split\s*bill|patungan|qris)\b/iu;
const NEGATIVE_TONE_PATTERN =
  /\b(?:anjing|anjg|anjir|anjay|bangsat|bgst|babi|kontol|kntl|memek|mmk|ngentot|janc[ou]k|asu|bajingan|keparat|tai|taik|bacot|goblok|gblk|tolol|tll|bego|bodoh|idiot|brengsek|kampret|sialan|fuck(?:ing)?|shit|bullshit|stupid|dumb|gajelas|ga\s*jelas|gak\s*jelas|gak\s*guna|ga\s*guna|sampah\s+banget|parah\s+banget\s+(?:lu|lo|kamu|sih|nih)|kesel\s+banget|capek\s+banget|stres\s+banget|lagi\s+badmood)\b/iu;

function normalizeMobileShorthand(message: string): string {
  return message
    .replace(/([a-zA-Z])\1{2,}/g, '$1')
    .replace(/\bbrp\b/gi, 'berapa')
    .replace(/\bbln\b/gi, 'bulan')
    .replace(/\bmgg\b/gi, 'minggu')
    .replace(/\bgmn\b/gi, 'gimana')
    .replace(/\bkmrn\b/gi, 'kemarin');
}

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
  const normalized = normalizeMobileShorthand(trimmed);

  if (
    CONVERSATIONAL_REPAIR_PATTERN.test(normalized) ||
    (NEGATIVE_TONE_PATTERN.test(normalized) && !ACTIONABLE_BANKING_PATTERN.test(normalized))
  ) {
    return {
      optimisticReaction: {
        mood: 'calm',
        captionHint: 'Sebentar ya, NARA bantu luruskan...',
      },
    };
  }

  const detected = isFixedReplyMessage(normalized) ? 'UNKNOWN' : detectHighLevelIntent(normalized);

  if (detected === 'UNKNOWN') {
    if (SAVINGS_SIMULATION_PATTERN.test(normalized)) {
      return {
        optimisticReaction: {
          mood: 'encouraging',
          captionHint: 'Menghitung simulasi tabunganmu...',
        },
      };
    }
    if (
      FAQ_PRODUCT_PATTERN.test(normalized) &&
      (EDUCATIONAL_QUESTION_PATTERN.test(normalized) || normalized.split(/\s+/).length <= 5)
    ) {
      return {
        optimisticReaction: {
          mood: 'thinking',
          captionHint: 'Mencari info produk BNI & fitur wondr...',
        },
      };
    }
  }

  switch (detected) {
    case 'TRANSFER': {
      const amount = parseIndonesianAmount(trimmed);
      const recipientHint = extractRecipientQuery(trimmed);
      const isRepeat = REPEAT_INTENT_PATTERN.test(normalized) && !amount;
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
          captionHint: isRepeat
            ? `Mengambil riwayat transfer terakhir${targetSuffix}...`
            : `Menyiapkan draf transfer${targetSuffix}...`,
        },
      };
    }

    case 'TOPUP_BILL': {
      const amount = parseIndonesianAmount(trimmed);
      const isRepeat = REPEAT_INTENT_PATTERN.test(normalized) && !amount;
      return {
        intentHint: {
          tier0Action: 'TOPUP_BILL',
          extractedAmount: amount,
          confidence: source === 'QUICK_PROMPT' || amount ? 'HIGH' : 'MEDIUM',
          source,
        },
        optimisticReaction: {
          mood: 'confident',
          captionHint: isRepeat
            ? 'Mengambil riwayat top-up e-wallet terakhirmu...'
            : 'Menyiapkan draf top-up & tagihanmu...',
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
