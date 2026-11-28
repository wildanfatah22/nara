/**
 * Pure deterministic parser for informal Indonesian financial commands (Sahabat Wondr MVP).
 */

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
 * Extracts IDR nominal from informal Indonesian phrases:
 * e.g. "500rb", "500k", "500 ribu", "dua ratus ribu", "1,5 juta", "setengah juta", "Rp 250.000".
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

  // Match number + unit: 500rb, 500k, 500 ribu, 1,5 juta, 2.5 jt
  const unitMatch = normalized.match(
    /(?:rp\s*)?(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)\b/
  );
  if (unitMatch) {
    const rawNum = unitMatch[1].replace(',', '.');
    const base = Number(rawNum);
    if (!Number.isFinite(base) || base <= 0) return null;
    const unit = unitMatch[2];
    if (unit === 'jt' || unit === 'juta') {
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
    !/\b(transfer|kirim|tf|isi|topup|top-up|bayar)\b/.test(lower)
  ) {
    return 'MUTATION_QUERY';
  }

  if (
    /\b(isi|topup|top-up|top up|bayar)\b/.test(lower) ||
    /\b(gopay|ovo|linkaja|listrik|pln|pdam|air)\b/.test(lower)
  ) {
    return 'TOPUP_BILL';
  }

  if (/\b(transfer|kirim|tf)\b/.test(lower)) {
    return 'TRANSFER';
  }

  return 'UNKNOWN';
}

/**
 * Extracts recipient alias name from transfer commands like "transfer ke Andi 500rb".
 */
export function extractRecipientQuery(message: string): string | null {
  const cleaned = message
    .replace(/(?:rp\s*)?\d+(?:[.,]\d+)?\s*(?:rb|ribu|k|jt|juta)\b/gi, '')
    .replace(SPOKEN_AMOUNT_PHRASE_REGEX, '')
    .replace(/(?:rp\s*)?(?:\d{1,3}(?:\.\d{3})+|\d{4,11})\b/gi, '')
    .replace(/\b(mau|tolong|coba|dong|ya|sebesar|senilai|nominal|rupiah)\b/gi, ' ')
    .trim();

  const keMatch = cleaned.match(/(?:transfer|kirim|tf)?\s*(?:ke|buat|untuk)\s+([a-zA-Z\s]{2,30})/i);
  if (keMatch?.[1]) {
    const candidate = keMatch[1].trim().replace(/\s+/g, ' ');
    return candidate.length >= 2 ? candidate : null;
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

  let period = '2026-11';
  let periodLabel = 'November 2026 (bulan ini)';
  if (/\b(bulan lalu|oktober|okt)\b/.test(lower)) {
    period = '2026-10';
    periodLabel = 'Oktober 2026 (bulan lalu)';
  } else if (/\b(september|sep)\b/.test(lower)) {
    period = '2026-09';
    periodLabel = 'September 2026';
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

  // Extract merchant after "di <merchant>" up to "kemarin|ke|sama|dengan"
  const merchantMatch = message.match(
    /\bdi\s+([a-zA-Z0-9\s]{2,30}?)(?=\s+(?:kemarin|hari ini|tadi|ke|sama|dengan|sama rata)\b|$)/i
  );
  const merchantQuery = merchantMatch?.[1]?.trim() ?? null;

  // Extract participants after "ke <names>" or "sama <names>"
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

  // Extract day of month: "tiap tanggal 1", "setiap tanggal 25"
  const dayMatch = message.match(/\b(?:tiap|setiap)\s+tanggal\s+(\d{1,2})\b/i);
  const parsedDay = dayMatch ? Math.min(28, Math.max(1, Number(dayMatch[1]))) : 1;

  const isWeekly = /\b(tiap|setiap)\s+minggu\b/i.test(message);
  const schedulePattern = isWeekly ? 'WEEKLY' : `MONTHLY_DAY_${parsedDay}`;
  const scheduleLabel = isWeekly
    ? 'Setiap minggu'
    : `Setiap tanggal ${parsedDay}`;

  // Clean out schedule & amount phrases before extracting recipient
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
