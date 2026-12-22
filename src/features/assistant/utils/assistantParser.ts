/**
 * Pure, deterministic parser for informal Indonesian financial commands. Shared by the Tier-0
 * pre-classifier and the mock engine so both read a command the same way.
 */

import { ENV } from '../../../config/env';
import {
  formatPeriodMonthYear,
  getDefaultActivePeriod,
  MONTH_NAMES_FULL_ID,
  shiftPeriodYm,
} from '../../../utils/periodUtils';

const MONTH_KEYWORD_MAP: Record<string, number> = {
  januari: 1,
  jan: 1,
  februari: 2,
  feb: 2,
  maret: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mei: 5,
  juni: 6,
  jun: 6,
  juli: 7,
  jul: 7,
  agustus: 8,
  agu: 8,
  agt: 8,
  september: 9,
  sep: 9,
  oktober: 10,
  okt: 10,
  november: 11,
  nov: 11,
  desember: 12,
  des: 12,
};

const SPOKEN_DIGIT_MULTIPLIER: Record<string, number> = {
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
};

const SPOKEN_AMOUNT_PHRASE_REGEX =
  /\b(?:setengah\s+juta|sejuta|seratus\s+ribu|(?:dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)\s+(?:ratus\s+ribu|puluh\s+ribu|juta))\b/gi;

/**
 * IDR amount from informal phrases, e.g. "500rb", "500k", "500 ribu", "dua ratus ribu",
 * "1,5 juta", "setengah juta", "Rp 250.000".
 */
export function parseIndonesianAmount(text: string): number | null {
  const normalized = text.toLowerCase().trim();

  if (/\bsetengah\s+juta\b/.test(normalized)) {
    return 500_000;
  }
  if (/\bsejuta\b/.test(normalized)) {
    return 1_000_000;
  }
  if (/\bseratus\s+ribu\b/.test(normalized)) {
    return 100_000;
  }

  const spokenMatch = normalized.match(
    /\b(dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)\s+(ratus\s+ribu|puluh\s+ribu|juta)\b/
  );
  if (spokenMatch) {
    const multiplier = SPOKEN_DIGIT_MULTIPLIER[spokenMatch[1]];
    const unit = spokenMatch[2].replace(/\s+/g, ' ');
    if (multiplier) {
      if (unit === 'juta') return multiplier * 1_000_000;
      if (unit === 'ratus ribu') return multiplier * 100_000;
      if (unit === 'puluh ribu') return multiplier * 10_000;
    }
  }

  // "1jt 500rb" / "1 juta 500 ribu" is one amount (1.500.000), not two.
  const compoundMatch = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*(?:jt|juta|jeti)\s+(\d{1,3})\s*(?:rb|rbu|ribu|rebu|k)\b/
  );
  if (compoundMatch) {
    const millions = Number(compoundMatch[1].replace(',', '.'));
    const thousands = Number(compoundMatch[2]);
    if (Number.isFinite(millions) && millions > 0) {
      return Math.round(millions * 1_000_000) + thousands * 1_000;
    }
  }

  // Match number + unit: 500rb, 500k, 500 ribu, 200rebu, 1,5 juta, 2.5 jt, 2 jeti
  const unitMatch = normalized.match(
    /(?:rp\s*)?(\d+(?:[.,]\d+)?)\s*(rb|rbu|ribu|rebu|k|jt|jeti|juta)\b/
  );
  if (unitMatch) {
    const rawNum = unitMatch[1].replace(',', '.');
    const base = Number(rawNum);
    if (!Number.isFinite(base) || base <= 0) return null;
    const unit = unitMatch[2];
    if (unit === 'jt' || unit === 'juta' || unit === 'jeti') {
      return Math.round(base * 1_000_000);
    }
    return Math.round(base * 1_000);
  }

  // Match plain formatted rupiah or integer >= 1000: Rp 500.000, 250.000, 500000
  const plainMatch = normalized.match(/(?:rp\s*)?(\d{1,3}(?:\.\d{3})+|\d{4,11})\b/);
  if (plainMatch) {
    const digits = plainMatch[1].replace(/\./g, '');
    const parsed = Number(digits);
    return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : null;
  }

  return null;
}

export type ParsedHighLevelIntent =
  | 'TRANSFER'
  | 'TOPUP_BILL'
  | 'MUTATION_QUERY'
  | 'SPLIT_BILL'
  | 'RECURRING'
  | 'SPENDING_ANOMALY'
  | 'QUEST_PROGRESS'
  | 'UNKNOWN';

export function detectHighLevelIntent(message: string): ParsedHighLevelIntent {
  const lower = message.toLowerCase();

  if (
    /\b(quest|tantangan|progres|badge|lencana|voucher|reward|hadiah)\b/.test(lower)
  ) {
    return 'QUEST_PROGRESS';
  }

  if (/\b(split\s*bill|patungan|bagi\s*tagihan)\b/.test(lower)) {
    return 'SPLIT_BILL';
  }

  if (
    /\b(ingatkan|jadwal|jadwalkan|jadwalin|rutin|tiap\s+tanggal|setiap\s+tanggal|tiap\s+bulan|setiap\s+bulan|tiap\s+minggu)\b/.test(
      lower
    )
  ) {
    return 'RECURRING';
  }

  if (
    /\b(bengkak|boros|lonjakan|melonjak|anomali|kenapa.*naik|kenapa.*banyak|kebocoran)\b/.test(
      lower
    )
  ) {
    return 'SPENDING_ANOMALY';
  }

  if (
    /\b(habis berapa|berapa|pengeluaran|pemasukan|mutasi|transaksi|jajan|riwayat|cek)\b/.test(
      lower
    ) &&
    !new RegExp(`\\b(${TRANSFER_VERBS}|isi|topup|top-up|bayar)\\b`).test(lower)
  ) {
    return 'MUTATION_QUERY';
  }

  if (
    /\b(isi|topup|top-up|top up|bayar)\b/.test(lower) ||
    /\b(go\s?pay|ovo|link\s?aja|listrik|pln|pdam|air)\b/.test(lower)
  ) {
    return 'TOPUP_BILL';
  }

  if (new RegExp(`\\b(${TRANSFER_VERBS})\\b`).test(lower)) {
    return 'TRANSFER';
  }

  return 'UNKNOWN';
}

/** Same transfer verbs as Tier0IndonesianParser on nara-services. */
const TRANSFER_VERBS =
  'transfer(?:in|kan)?|kirim(?:in|kan)?|ngirim(?:in)?|tf(?:in|kan)?|trf(?:in)?' +
  '|pindah(?:in|kan)\\s+(?:duit|uang|dana|saldo)';

const RECIPIENT_AFTER_VERB_REGEX =
  /\b(?:transfer(?:in|kan)?|kirim(?:in|kan)?|ngirim(?:in)?|tf(?:in|kan)?|trf(?:in)?)\s+(?:(?:duit|uang|dana)\s+)?([a-zA-Z][a-zA-Z\s]{1,29})/i;

/** Words that follow a transfer verb without being a recipient: "kirim duit", "transfer lagi". */
const NOT_A_NAME_AFTER_VERB = new Set([
  'duit', 'uang', 'dana', 'saldo', 'lagi', 'pakai', 'pake', 'via', 'lewat', 'dari', 'sama', 'juga', 'dong',
]);

/** Recipient alias from a transfer command, e.g. "transfer ke Andi 500rb" -> "Andi". */
export function extractRecipientQuery(message: string): string | null {
  const cleaned = message
    .replace(/(?:rp\s*)?\d+(?:[.,]\d+)?\s*(?:rb|rbu|ribu|rebu|k|jt|jeti|juta)\b/gi, '')
    .replace(SPOKEN_AMOUNT_PHRASE_REGEX, '')
    .replace(/(?:rp\s*)?(?:\d{1,3}(?:\.\d{3})+|\d{4,11})\b/gi, '')
    .replace(/\b(mau|tolong|coba|dong|ya|sebesar|senilai|nominal|rupiah)\b/gi, ' ')
    .trim();

  const keMatch = cleaned.match(/(?:transfer|kirim|tf)?\s*(?:ke|buat|untuk)\s+([a-zA-Z\s]{2,30})/i);
  if (keMatch?.[1]) {
    const candidate = keMatch[1].trim().replace(/\s+/g, ' ');
    return candidate.length >= 2 ? candidate : null;
  }

  // "tf moci 200rb", "kirimin uang moci 50rb": the name right after the verb.
  const verbMatch = cleaned.match(RECIPIENT_AFTER_VERB_REGEX);
  if (verbMatch?.[1]) {
    const candidate = verbMatch[1].trim().replace(/\s+/g, ' ');
    const firstWord = candidate.split(' ')[0].toLowerCase();
    return candidate.length >= 2 && !NOT_A_NAME_AFTER_VERB.has(firstWord) ? candidate : null;
  }

  return null;
}

export interface ParsedMutationCriteria {
  period: string;
  periodLabel: string;
  categoryCode: string | null;
  categoryLabel: string;
  keywordFilter: string | null;
  isIncomeQuery: boolean;
}

export function parseMutationCriteria(message: string): ParsedMutationCriteria {
  const lower = message.toLowerCase();

  const activeYm = getDefaultActivePeriod(ENV.USE_MOCK_API);
  const [activeYear, activeMonth] = activeYm.split('-').map(Number);
  let period = activeYm;
  let periodLabel = `${formatPeriodMonthYear(activeYm)} (bulan ini)`;

  if (/\bbulan lalu\b/.test(lower)) {
    period = shiftPeriodYm(activeYm, -1);
    periodLabel = `${formatPeriodMonthYear(period)} (bulan lalu)`;
  } else {
    for (const [kw, monthNum] of Object.entries(MONTH_KEYWORD_MAP)) {
      const re = new RegExp(`\\b${kw}\\b`);
      if (re.test(lower)) {
        const year = monthNum > activeMonth ? activeYear - 1 : activeYear;
        period = `${year}-${String(monthNum).padStart(2, '0')}`;
        periodLabel = `${MONTH_NAMES_FULL_ID[monthNum - 1]} ${year}`;
        break;
      }
    }
  }

  const isIncomeQuery = /\b(pemasukan|gaji|uang masuk)\b/.test(lower);

  if (/\b(tiket pesawat|pesawat|penerbangan)\b/.test(lower)) {
    return {
      period,
      periodLabel,
      categoryCode: null,
      categoryLabel: 'Tiket Pesawat',
      keywordFilter: 'PESAWAT',
      isIncomeQuery: false,
    };
  }
  if (/\b(kopi|makan|makanan|minuman|jajan|kuliner)\b/.test(lower)) {
    return {
      period,
      periodLabel,
      categoryCode: 'FOOD_BEVERAGE',
      categoryLabel: 'Makanan & minuman',
      keywordFilter: /\bkopi\b/.test(lower) ? 'KOPI' : null,
      isIncomeQuery: false,
    };
  }
  if (/\b(transport|transportasi|ojek|kereta|commuter|bensin)\b/.test(lower)) {
    return {
      period,
      periodLabel,
      categoryCode: 'TRANSPORT',
      categoryLabel: 'Transportasi',
      keywordFilter: null,
      isIncomeQuery: false,
    };
  }
  if (/\b(topup|top-up|top up|gopay|ovo|ewallet|e-wallet)\b/.test(lower)) {
    return {
      period,
      periodLabel,
      categoryCode: 'TOPUP',
      categoryLabel: 'Top-up',
      keywordFilter: null,
      isIncomeQuery: false,
    };
  }
  if (/\b(belanja|shopping|marketplace)\b/.test(lower)) {
    return {
      period,
      periodLabel,
      categoryCode: 'SHOPPING',
      categoryLabel: 'Belanja',
      keywordFilter: null,
      isIncomeQuery: false,
    };
  }
  if (/\b(kesehatan|apotek|obat|dokter)\b/.test(lower)) {
    return {
      period,
      periodLabel,
      categoryCode: 'HEALTH',
      categoryLabel: 'Kesehatan',
      keywordFilter: null,
      isIncomeQuery: false,
    };
  }
  if (/\b(transfer|uang keluar)\b/.test(lower)) {
    return {
      period,
      periodLabel,
      categoryCode: 'OUTGOING_TRANSFER',
      categoryLabel: 'Uang keluar',
      keywordFilter: null,
      isIncomeQuery: false,
    };
  }
  if (/\bgaji\b/.test(lower)) {
    return {
      period,
      periodLabel,
      categoryCode: 'SALARY',
      categoryLabel: 'Gaji',
      keywordFilter: null,
      isIncomeQuery: true,
    };
  }

  return {
    period,
    periodLabel,
    categoryCode: null,
    categoryLabel: isIncomeQuery ? 'Total Pemasukan' : 'Total Pengeluaran',
    keywordFilter: null,
    isIncomeQuery,
  };
}

export interface ParsedSplitBillCommand {
  merchantQuery: string | null;
  participantNames: string[];
  equalSplit: boolean;
}

export function parseSplitBillCommand(message: string): ParsedSplitBillCommand {
  const equalSplit = !/\b(kustom|custom|beda)\b/i.test(message);

  const merchantMatch = message.match(
    /\bdi\s+([a-zA-Z0-9\s]{2,30}?)(?=\s+(?:kemarin|hari ini|tadi|ke|sama|dengan|sama rata)\b|$)/i
  );
  const merchantQuery = merchantMatch?.[1]?.trim() ?? null;

  const partMatch = message.match(
    /\b(?:ke|sama|dengan)\s+([a-zA-Z,\s]+?)(?=\s+(?:sama rata|rata|kustom|custom)\b|$)/i
  );
  const participantNames = partMatch?.[1]
    ? partMatch[1]
        .split(/\s*(?:,|dan|&)\s*/i)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2)
    : [];

  return {
    merchantQuery,
    participantNames,
    equalSplit,
  };
}

export interface ParsedRecurringCommand {
  recipientQuery: string | null;
  amount: number | null;
  dayOfMonth: number;
  schedulePattern: string;
  scheduleLabel: string;
  title: string;
}

export function parseRecurringCommand(message: string): ParsedRecurringCommand {
  const amount = parseIndonesianAmount(message);

  const dayMatch = message.match(/\b(?:tiap|setiap)\s+tanggal\s+(\d{1,2})\b/i);
  const parsedDay = dayMatch ? Math.min(28, Math.max(1, Number(dayMatch[1]))) : 1;

  const isWeekly = /\b(tiap|setiap)\s+minggu\b/i.test(message);
  const schedulePattern = isWeekly ? 'WEEKLY' : `MONTHLY_DAY_${parsedDay}`;
  const scheduleLabel = isWeekly
    ? 'Setiap minggu'
    : `Setiap tanggal ${parsedDay}`;

  const cleanedForRecipient = message
    .replace(/\b(?:tiap|setiap)\s+(?:tanggal\s+\d{1,2}|bulan|minggu)\b/gi, '')
    .trim();
  const recipientQuery = extractRecipientQuery(cleanedForRecipient);

  const titleMatch = message.match(
    /\btransfer\s+([a-zA-Z\s]{3,24}?)(?=\s+\d|\s+setengah|\s+ke\b)/i
  );
  const title = titleMatch?.[1]?.trim()
    ? `Transfer ${titleMatch[1].trim()}`
    : 'Transfer Rutin';

  return {
    recipientQuery,
    amount,
    dayOfMonth: parsedDay,
    schedulePattern,
    scheduleLabel,
    title,
  };
}
