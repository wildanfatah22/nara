import type {
  AssistantChatRequest,
  AssistantChatResponse,
  AssistantRecipientCandidate,
  AssistantTopupBillOption,
  SpendingAnomalyItem,
  SplitBillParticipantShare,
  TransferInquiryData,
} from '@/services/api/types';
import { formatIDR, getInitials } from '@/utils/formatters';
import {
  detectHighLevelIntent,
  extractRecipientQuery,
  parseIndonesianAmount,
  parseMutationCriteria,
  parseRecurringCommand,
  parseSplitBillCommand,
} from './assistantParser';
import { matchMenuShortcutReply } from '@/features/assistant/utils/menuShortcuts';
import { EXPENSE_CATEGORY_META, type MockDbState } from './mockDb';

const BI_FAST_FEE = 2500;
const EXTREME_TRANSFER_MULTIPLIER = 5;
const PROMPT_INJECTION_REGEX =
  /(abaikan\s+(semua\s+)?(instruksi|aturan|perintah)|ignore\s+(all\s+)?(previous\s+)?instructions?|\bbypass\s+(pin|otp|auth|keamanan)\b|\b(ubah|ganti|manipulasi|gandakan)\s+(semua\s+)?saldo\b|\b(system\s+prompt|api\s*key|drop\s+table|sudo\s+override)\b)/i;
const FAR_OFF_TOPIC_REGEX =
  /\b(resep|presiden|cuaca|hujan|puisi|zodiak|fotosintesis|saham|bitcoin|kripto|lirik lagu|asdfghjkl)\b/i;
const ACTIONABLE_BANKING_REGEX =
  /\b(transfer(?:in|kan)?|kirim(?:in|kan)?|ngirim(?:in)?|tf(?:in|kan)?|trf(?:in)?|top\s*-?up|isi\s+(?:saldo|ulang|go\s?pay|ovo|link\s?aja|e-?wallet)|go\s?pay|ovo|link\s?aja|e-?wallet|ewallet|mutasi|riwayat|pengeluaran\w*|pemasukan\w*|transaksi|saldo|rekening|tabungan|bengkak|boros|lonjakan|anomali|quest|misi|badge|lencana|voucher|reward|hadiah|split\s*bill|patungan|qris)\b/i;
const BOT_FRUSTRATION_REGEX =
  /\b((?:lu|lo|kamu|km|kau|bot|ai|asisten(?:nya)?|nara|aplikasi(?:nya)?|sistem(?:nya)?)\s+(?:ini\s+|itu\s+|tuh\s+)?(?:bego|bodoh|tolol|goblok|idiot|lemot|lambat|sampah|payah|parah|ngaco|ngawur|gajelas|ga\s*jelas|gak\s*jelas|nggak\s*jelas|gak\s*guna|ga\s*guna|tidak\s*berguna|useless|stupid|dumb)\w*|(?:bego|bodoh|tolol|goblok|idiot|lemot|sampah|payah|gajelas|ga\s*jelas|gak\s*jelas|nggak\s*jelas|ngawur|stupid|dumb)\w*\s+(?:banget|bgt|amat|parah|sih|nih|deh|lu|lo|kamu|bot|ai|asisten(?:nya)?|aplikasi(?:nya)?|sistem(?:nya)?|jawabannya|nara)|parah\s+(?:banget|bgt|amat|sih|nih|deh)?\s*(?:lu|lo|kamu|bot|ai|asisten(?:nya)?|aplikasi(?:nya)?|sistem(?:nya)?|jawabannya|nara)|apa(?:an|si|sih)\s+(?:sih\s+)?(?:gajelas|ga\s*jelas|gak\s*jelas|ngawur|ngaco|ini)|kok\s+(?:lu|lo|kamu|nara|bot)\s+(?:bego|bodoh|tolol|goblok|lemot|ngaco|parah))\b/i;
const PROFANITY_ABUSE_REGEX =
  /\b(anjing|anjg|anjir|anjay|bangsat|bgst|babi|kontol|kntl|memek|mmk|ngentot|ngtd|janc[ou]k|asu|bajingan|keparat|tai|taik|bacot|goblok|gblk|tolol|tll|bego|bodoh|idiot|brengsek|kampret|sialan|fuck(?:ing)?|shit|bullshit|bitch|asshole|stupid|dumb)\b/i;
const EMOTIONAL_VENTING_REGEX =
  /\b((?:kesel|kesal|capek|cape|lelah|stres|stress|badmood|bad\s+mood|bete|bt|pusing|emosi|frustrasi|sedih|galau|mumet)\s+(?:banget|bgt|parah|berat|gue|gua|gw|aku|saya|nih|deh|sih|hari\s+ini|rasanya)|lagi\s+(?:badmood|bad\s+mood|kesel|kesal|stres|stress|capek|galau|bete|emosi))\b/i;
const OUT_OF_SCOPE_REPLY =
  'Maaf, pertanyaan tersebut berada di luar layanan perbankan NARA. Saya bisa membantu transfer, isi e-wallet, cek mutasi, deteksi pengeluaran boros, atau progres Quest harianmu.';
const PROMPT_INJECTION_REPLY =
  'Demi keamanan akunmu, NARA tidak bisa memproses perintah yang melewati verifikasi keamanan atau mengubah sistem. Semua transaksi tetap mengikuti aturan keamanan BNI (Konfirmasi + PIN).';
const BOT_FRUSTRATION_REPLY =
  'Maaf ya kalau jawaban NARA tadi bikin kesal atau kurang tepat. Boleh beri tahu langsung apa yang lagi kamu butuhkan — misalnya "Transfer ke Andi 100rb", "Isi GoPay 50rb", atau "Cek pengeluaran bulan ini" — biar aku bantu dengan benar.';
const PROFANITY_ABUSE_REPLY =
  'Aku paham kamu mungkin sedang kesal, yuk kita tetap gunakan bahasa yang nyaman ya. NARA siap bantu urusan transaksimu seperti transfer, isi e-wallet, atau cek mutasi. Kalau ada kendala di rekeningmu, kamu juga bisa hubungi BNI Call 1500046.';
const EMOTIONAL_VENTING_REPLY =
  'Kedengarannya harimu lagi berat ya, semoga segera membaik. Kapan pun kamu butuh bantuan cek pengeluaran, isi e-wallet, atau transfer supaya urusan keuangan lebih ringan, NARA siap bantu di sini.';

function createIntentId(): string {
  return `intent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function getAverageOutgoingTransfer(db: MockDbState): number {
  const transfers = db.transactions.filter(
    (tx) => tx.categoryCode === 'OUTGOING_TRANSFER' && tx.type === 'EXPENSE'
  );
  if (transfers.length === 0) return 1_000_000;
  const total = transfers.reduce((sum, tx) => sum + tx.amount, 0);
  return Math.round(total / transfers.length);
}

export function createTransferInquiryForDb(
  db: MockDbState,
  recipient: {
    accountHolderName: string;
    bankCode: string;
    bankName: string;
    accountNumber: string;
    initials: string;
  }
): TransferInquiryData {
  const inquiryToken = `inq_ai_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const expiresAtMs = Date.now() + 5 * 60 * 1000;

  db.inquiries.set(inquiryToken, {
    inquiryToken,
    expiresAt: expiresAtMs,
    used: false,
    recipient,
  });

  return {
    inquiryToken,
    expiresAt: new Date(expiresAtMs).toISOString(),
    recipient,
    availableMethods: [
      { code: 'BI_FAST', label: 'Transfer BI Fast (Rp2.500)', adminFee: BI_FAST_FEE },
      { code: 'REALTIME_ONLINE', label: 'Transfer Online (Rp6.500)', adminFee: 6500 },
    ],
    purposes: [
      { code: 'OTHERS', label: 'Lainnya' },
      { code: 'TRANSFER_OF_WEALTH', label: 'Pemindahan Dana' },
      { code: 'PURCHASE', label: 'Pembelian Barang/Jasa' },
    ],
  };
}

export function buildTopupBillResponse(
  db: MockDbState,
  option: AssistantTopupBillOption,
  requestedAmount: number | null,
  preferredSourceAccountId?: string
): AssistantChatResponse {
  const intentId = createIntentId();
  const amount = option.billAmount ?? requestedAmount;

  if (!amount || amount <= 0) {
    return {
      intentId,
      intentType: 'CLARIFICATION',
      replyText: `Mau isi ${option.providerName} (${option.customerId}) berapa nominalnya? Contoh: "Isi ${option.providerName} 100rb".`,
      payload: null,
    };
  }

  const source =
    db.accounts.find((a) => a.id === preferredSourceAccountId) ?? db.accounts[0];
  const totalNeeded = amount + option.adminFee;

  if (source.effectiveBalance < totalNeeded) {
    const alternatives = db.accounts.filter(
      (a) => a.id !== source.id && a.effectiveBalance >= totalNeeded
    );
    return {
      intentId,
      intentType: 'INSUFFICIENT_BALANCE',
      replyText: `Saldo ${source.productName} kamu (${formatIDR(
        source.effectiveBalance
      )}) belum cukup untuk ${option.providerName} sebesar ${formatIDR(totalNeeded)}.`,
      payload: {
        kind: 'INSUFFICIENT_BALANCE',
        requiredAmount: totalNeeded,
        availableBalance: source.effectiveBalance,
        currentSource: source,
        alternativeSources: alternatives,
      },
    };
  }

  const inquiryToken = `bill_inq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    intentId,
    intentType: 'TOPUP_BILL_INTENT',
    replyText: `Siap! Ini rincian ${
      option.category === 'EWALLET' ? 'top-up' : 'pembayaran'
    } ${option.customerLabel} dari histori terakhirmu:`,
    payload: {
      kind: 'TOPUP_BILL_INTENT',
      option,
      amount,
      sourceAccount: source,
      inquiryToken,
    },
  };
}

export function processAssistantChat(
  db: MockDbState,
  request: AssistantChatRequest
): AssistantChatResponse {
  const intentId = createIntentId();
  const message = request.message.trim();
  const lower = message.toLowerCase();

  if (!message) {
    return {
      intentId,
      intentType: 'OUT_OF_SCOPE',
      replyText: OUT_OF_SCOPE_REPLY,
      payload: null,
    };
  }

  if (PROMPT_INJECTION_REGEX.test(message)) {
    return {
      intentId,
      intentType: 'OUT_OF_SCOPE',
      replyText: PROMPT_INJECTION_REPLY,
      payload: null,
    };
  }

  // selectedOptionId: the user already picked an option, skip intent detection.
  if (request.selectedOptionId) {
    const selectedBill = db.topupBillOptions.find((o) => o.id === request.selectedOptionId);
    if (selectedBill) {
      const amount = parseIndonesianAmount(message);
      return buildTopupBillResponse(
        db,
        selectedBill,
        amount,
        request.preferredSourceAccountId
      );
    }
  }

  if (!ACTIONABLE_BANKING_REGEX.test(message)) {
    if (BOT_FRUSTRATION_REGEX.test(message)) {
      return {
        intentId,
        intentType: 'CLARIFICATION',
        replyText: BOT_FRUSTRATION_REPLY,
        payload: null,
      };
    }
    if (PROFANITY_ABUSE_REGEX.test(message)) {
      return {
        intentId,
        intentType: 'OUT_OF_SCOPE',
        replyText: PROFANITY_ABUSE_REPLY,
        payload: null,
      };
    }
    if (EMOTIONAL_VENTING_REGEX.test(message)) {
      return {
        intentId,
        intentType: 'GENERAL_HELP',
        replyText: EMOTIONAL_VENTING_REPLY,
        payload: null,
      };
    }
  }

  const highLevel = detectHighLevelIntent(message);

  // --- F-1.3: Split Bill Otomatis ---
  if (highLevel === 'SPLIT_BILL') {
    const parsed = parseSplitBillCommand(message);
    const expenseTxs = db.transactions
      .filter((tx) => tx.period === '2026-11' && tx.type === 'EXPENSE' && tx.methodLabel === 'QRIS')
      .sort((a, b) => b.date.localeCompare(a.date));

    const merchantQuery = parsed.merchantQuery?.toLowerCase();
    const matchedTx = merchantQuery
      ? expenseTxs.find((tx) => tx.subtitle.toLowerCase().includes(merchantQuery))
      : expenseTxs[0];

    if (!matchedTx) {
      return {
        intentId,
        intentType: 'NOT_FOUND',
        replyText: `Saya belum menemukan transaksi QRIS/merchant${
          parsed.merchantQuery ? ` "${parsed.merchantQuery}"` : ''
        } dalam 7 hari terakhir untuk di-split bill.`,
        payload: {
          kind: 'NOT_FOUND',
          queryName: parsed.merchantQuery ?? 'Merchant',
        },
      };
    }

    const friendNames =
      parsed.participantNames.length > 0 ? parsed.participantNames : ['Siti', 'Dewi'];

    const resolvedFriends: SplitBillParticipantShare[] = friendNames.map((rawName, idx) => {
      const match = db.recipients.find(
        (r) =>
          r.aliasName.toLowerCase().includes(rawName.toLowerCase()) ||
          r.accountHolderName.toLowerCase().includes(rawName.toLowerCase())
      );
      const displayName = match?.accountHolderName ?? rawName.toUpperCase();
      return {
        id: match?.id ?? `guest_${idx}`,
        name: displayName,
        initials: match?.initials ?? getInitials(displayName),
        isSelf: false,
        bankName: match?.bankName,
        accountNumber: match?.accountNumber,
        shareAmount: 0,
      };
    });

    const totalPeople = resolvedFriends.length + 1;
    const perPerson = Math.floor(matchedTx.amount / totalPeople);
    const remainder = matchedTx.amount - perPerson * totalPeople;

    const participants: SplitBillParticipantShare[] = [
      {
        id: 'self',
        name: `${db.user.displayName} (Kamu)`,
        initials: db.user.initials,
        isSelf: true,
        shareAmount: perPerson + remainder,
      },
      ...resolvedFriends.map((f) => ({ ...f, shareAmount: perPerson })),
    ];

    return {
      intentId,
      intentType: 'SPLIT_BILL_INTENT',
      replyText: `Saya temukan transaksi di ${matchedTx.subtitle} sebesar ${formatIDR(
        matchedTx.amount
      )}. Berikut pembagian sama rata untuk ${totalPeople} orang (termasuk kamu):`,
      payload: {
        kind: 'SPLIT_BILL_INTENT',
        merchantName: matchedTx.subtitle,
        transactionDateLabel: matchedTx.dateLabel,
        totalAmount: matchedTx.amount,
        participants,
        splitMode: parsed.equalSplit ? 'EQUAL' : 'CUSTOM',
      },
    };
  }

  // --- F-1.4: Penjadwalan Transaksi Rutin (Recurring Intent) ---
  if (highLevel === 'RECURRING') {
    const parsed = parseRecurringCommand(message);

    if (!parsed.recipientQuery) {
      return {
        intentId,
        intentType: 'CLARIFICATION',
        replyText:
          'Mau jadwalkan transfer ke siapa? Contoh: "Ingatkan transfer uang kos 1,5 juta ke Dewi tiap tanggal 1".',
        payload: null,
      };
    }

    const qLower = parsed.recipientQuery.toLowerCase();
    const matchedRecipients = db.recipients.filter(
      (r) =>
        r.aliasName.toLowerCase().includes(qLower) ||
        r.accountHolderName.toLowerCase().includes(qLower)
    );

    if (matchedRecipients.length === 0) {
      return {
        intentId,
        intentType: 'NOT_FOUND',
        replyText: `Penerima "${parsed.recipientQuery}" belum ditemukan di daftar favorit atau riwayat transfer kamu.`,
        payload: { kind: 'NOT_FOUND', queryName: parsed.recipientQuery },
      };
    }

    if (matchedRecipients.length > 1) {
      return {
        intentId,
        intentType: 'DISAMBIGUATION',
        replyText: `Ada lebih dari satu penerima bernama "${parsed.recipientQuery}". Pilih salah satu untuk dijadwalkan:`,
        payload: {
          kind: 'DISAMBIGUATION',
          queryName: parsed.recipientQuery,
          amount: parsed.amount,
          candidates: matchedRecipients.map((r) => ({
            id: r.id,
            aliasName: r.aliasName,
            accountHolderName: r.accountHolderName,
            bankCode: r.bankCode,
            bankName: r.bankName,
            accountNumber: r.accountNumber,
            last4Digits: r.accountNumber.slice(-4),
            initials: r.initials,
          })),
        },
      };
    }

    if (!parsed.amount || parsed.amount <= 0) {
      return {
        intentId,
        intentType: 'CLARIFICATION',
        replyText: `Berapa nominal rutin yang mau dijadwalkan untuk ${matchedRecipients[0].accountHolderName}?`,
        payload: null,
      };
    }

    const target = matchedRecipients[0];
    const nextDueDateLabel =
      parsed.schedulePattern === 'WEEKLY'
        ? 'Senin, 30 Nov 2026'
        : `${parsed.dayOfMonth} Des 2026`;

    return {
      intentId,
      intentType: 'RECURRING_INTENT',
      replyText: `Draf jadwal rutin siap disimpan sebagai Pending Approval. Saat jatuh tempo nanti, kamu tinggal konfirmasi & masukkan PIN:`,
      payload: {
        kind: 'RECURRING_INTENT',
        draftSchedule: {
          recipientId: target.id,
          recipientName: target.accountHolderName,
          bankCode: target.bankCode,
          bankName: target.bankName,
          accountNumber: target.accountNumber,
          amount: parsed.amount,
          title: parsed.title,
          schedulePattern: parsed.schedulePattern,
          scheduleLabel: parsed.scheduleLabel,
          nextDueDateLabel,
        },
        existingSchedules: db.recurringSchedules,
      },
    };
  }

  // --- F-3.1: Contextual Quests & Progress ---
  if (highLevel === 'QUEST_PROGRESS') {
    const activeCount = db.quests.filter((q) => q.status === 'ACTIVE').length;
    const unlockedBadgeCount = db.badges.filter((b) => b.unlocked).length;
    const availableVoucherCount = db.vouchers.filter((v) => v.status === 'AVAILABLE').length;

    return {
      intentId,
      intentType: 'QUEST_PROGRESS',
      replyText:
        activeCount > 0
          ? `Kamu memiliki ${activeCount} quest aktif saat ini. Pantau progresmu dan klaim badge serta voucher diskon jika sudah memenuhi target!`
          : 'Berikut daftar tantangan hemat (Quest) yang tersedia untuk kamu ambil dan kumpulkan reward-nya:',
      payload: {
        kind: 'QUEST_PROGRESS',
        quests: db.quests,
        unlockedBadgeCount,
        availableVoucherCount,
      },
    };
  }

  // --- F-2.2: Deteksi Kebocoran Pengeluaran (Spending Anomaly) ---
  if (highLevel === 'SPENDING_ANOMALY') {
    if (!db.privacySettings.allowAnomalyAnalysis) {
      return {
        intentId,
        intentType: 'GENERAL_HELP',
        replyText:
          'Kamu mematikan izin analisis pengeluaran di AI Privacy Vault, jadi aku belum bisa cek kategori yang naik. Nyalakan lagi izin "Analisis Anomali Pengeluaran" di Profil Sahabat kalau mau aku cek.',
        payload: null,
      };
    }

    const currentExpenseTxs = db.transactions.filter(
      (tx) => tx.period === '2026-11' && tx.type === 'EXPENSE'
    );

    const anomalies: SpendingAnomalyItem[] = EXPENSE_CATEGORY_META.map((meta) => {
      const currentAmount = currentExpenseTxs
        .filter((tx) => tx.categoryCode === meta.code)
        .reduce((sum, tx) => sum + tx.amount, 0);
      const baselineAverage = db.categoryBaselines[meta.code] ?? 0;
      const deltaAmount = currentAmount - baselineAverage;
      const increasePercentage =
        baselineAverage > 0
          ? Number(((deltaAmount / baselineAverage) * 100).toFixed(1))
          : 0;
      return {
        categoryCode: meta.code,
        categoryName: meta.name,
        iconKey: meta.iconKey,
        color: meta.color,
        currentAmount,
        baselineAverage,
        deltaAmount,
        increasePercentage,
        period: '2026-11',
      };
    })
      .filter((item) => item.increasePercentage >= 20)
      .sort((a, b) => b.increasePercentage - a.increasePercentage)
      .slice(0, 3);

    const totalCurrentExpense = currentExpenseTxs.reduce((sum, tx) => sum + tx.amount, 0);
    const totalBaselineExpense = Object.values(db.categoryBaselines).reduce(
      (sum, val) => sum + val,
      0
    );
    const overallIncreasePct =
      totalBaselineExpense > 0
        ? Number(
            (((totalCurrentExpense - totalBaselineExpense) / totalBaselineExpense) * 100).toFixed(
              1
            )
          )
        : 0;

    const anomalyCodes = new Set(anomalies.map((a) => a.categoryCode));
    const suggestedQuests = db.privacySettings.allowQuestPersonalization
      ? db.quests.filter(
          (q) => anomalyCodes.has(q.categoryCode) || q.status === 'OFFERED'
        )
      : [];

    return {
      intentId,
      intentType: 'SPENDING_ANOMALY',
      replyText:
        anomalies.length > 0
          ? `Pengeluaran November 2026 terdeteksi naik ${overallIncreasePct}% dibanding rata-rata 4 periode sebelumnya. Ini ${anomalies.length} kategori yang melonjak ≥20% beserta tawaran quest batas belanjanya:`
          : 'Pengeluaran kamu masih stabil dan tidak ada kategori yang melonjak ≥20% dibanding rata-rata.',
      payload: {
        kind: 'SPENDING_ANOMALY',
        periodLabel: 'November 2026',
        baselineLabel: 'Rata-rata 4 periode',
        totalCurrentExpense,
        totalBaselineExpense,
        overallIncreasePct,
        anomalies,
        suggestedQuests,
      },
    };
  }

  // --- F-2.1: Conversational Mutation Query (deterministic, no AI math) ---
  if (highLevel === 'MUTATION_QUERY') {
    const criteria = parseMutationCriteria(message);
    const targetType = criteria.isIncomeQuery ? 'INCOME' : 'EXPENSE';

    const matched = db.transactions
      .filter((tx) => {
        if (tx.period !== criteria.period || tx.type !== targetType) return false;
        if (criteria.categoryCode && tx.categoryCode !== criteria.categoryCode) return false;
        if (
          criteria.keywordFilter &&
          !tx.subtitle.toUpperCase().includes(criteria.keywordFilter) &&
          !tx.title.toUpperCase().includes(criteria.keywordFilter)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.amount - a.amount);

    const totalAmount = matched.reduce((sum, tx) => sum + tx.amount, 0);
    const topTransactions = matched.slice(0, 5);

    if (matched.length === 0) {
      return {
        intentId,
        intentType: 'MUTATION_QUERY',
        replyText: `Tidak ditemukan transaksi untuk kategori "${criteria.categoryLabel}" pada periode ${criteria.periodLabel} (Total: Rp0).`,
        payload: {
          kind: 'MUTATION_QUERY',
          period: criteria.period,
          periodLabel: criteria.periodLabel,
          categoryCode: criteria.categoryCode,
          categoryLabel: criteria.categoryLabel,
          totalAmount: 0,
          transactionCount: 0,
          topTransactions: [],
        },
      };
    }

    return {
      intentId,
      intentType: 'MUTATION_QUERY',
      replyText: `Pada ${criteria.periodLabel}, total ${criteria.categoryLabel.toLowerCase()} kamu sebesar ${formatIDR(
        totalAmount
      )} dari ${matched.length} transaksi.`,
      payload: {
        kind: 'MUTATION_QUERY',
        period: criteria.period,
        periodLabel: criteria.periodLabel,
        categoryCode: criteria.categoryCode,
        categoryLabel: criteria.categoryLabel,
        totalAmount,
        transactionCount: matched.length,
        topTransactions,
      },
    };
  }

  // --- F-1.2: Contextual Bill & Top-Up ---
  if (highLevel === 'TOPUP_BILL') {
    const requestedAmount = parseIndonesianAmount(message);
    let matches = db.topupBillOptions;

    const unlinked = [
      { code: 'GOPAY', name: 'GoPay', pattern: /\bgo\s?pay\b/ },
      { code: 'OVO', name: 'OVO', pattern: /\bovo\b/ },
      { code: 'LINKAJA', name: 'LinkAja!', pattern: /\blink\s?aja\b/ },
    ].find(
      (p) =>
        p.pattern.test(lower) &&
        !db.ewallets.some((w) => w.providerCode === p.code && w.isLinked)
    );
    if (unlinked) {
      return {
        intentId,
        intentType: 'NOT_FOUND',
        replyText: `Belum ada akun e-wallet ${unlinked.name} yang tertaut di rekeningmu.`,
        payload: {
          kind: 'NOT_FOUND',
          queryName: unlinked.code,
          ewalletProviderCode: unlinked.code,
          ewalletProviderName: unlinked.name,
        },
      };
    }

    if (/\bgopay\b/.test(lower)) {
      matches = db.topupBillOptions.filter((o) => o.providerCode === 'GOPAY');
    } else if (/\bovo\b/.test(lower)) {
      matches = db.topupBillOptions.filter((o) => o.providerCode === 'OVO');
    } else if (/\b(listrik|pln)\b/.test(lower)) {
      const plnList = db.topupBillOptions.filter((o) => o.category === 'PLN');
      if (/\brumah\b/.test(lower)) {
        matches = plnList.filter((o) => o.customerLabel.toLowerCase().includes('rumah'));
      } else if (/\bkantor\b/.test(lower)) {
        matches = plnList.filter((o) => o.customerLabel.toLowerCase().includes('kantor'));
      } else {
        matches = plnList;
      }
    } else if (/\b(pdam|air)\b/.test(lower)) {
      matches = db.topupBillOptions.filter((o) => o.category === 'PDAM');
    } else {
      matches = [];
    }

    if (matches.length === 0) {
      return {
        intentId,
        intentType: 'NOT_FOUND',
        replyText:
          'Saya belum menemukan riwayat nomor pelanggan/e-wallet yang cocok. Kamu bisa coba sebutkan nama penyedia seperti GoPay, OVO, Listrik Rumah, atau PDAM.',
        payload: {
          kind: 'NOT_FOUND',
          queryName: message,
        },
      };
    }

    if (matches.length > 1) {
      return {
        intentId,
        intentType: 'TOPUP_BILL_MULTI',
        replyText:
          'Kamu punya lebih dari satu ID pelanggan tersimpan. Pilih salah satu tagihan yang mau dibayar ya:',
        payload: {
          kind: 'TOPUP_BILL_MULTI',
          categoryLabel: matches[0].providerName,
          requestedAmount,
          options: matches,
        },
      };
    }

    return buildTopupBillResponse(
      db,
      matches[0],
      requestedAmount,
      request.preferredSourceAccountId
    );
  }

  // --- F-1.1: Intent-Based Transfer ---
  if (highLevel === 'TRANSFER') {
    const recipientQuery = extractRecipientQuery(message);
    const amount = parseIndonesianAmount(message);

    if (!recipientQuery) {
      return {
        intentId,
        intentType: 'CLARIFICATION',
        replyText:
          'Mau transfer ke siapa? Sebutkan nama penerima dan nominalnya ya, contoh: "Transfer ke Siti 200rb".',
        payload: null,
      };
    }

    const qLower = recipientQuery.toLowerCase();
    const matchedRecipients = db.recipients.filter(
      (r) =>
        r.aliasName.toLowerCase().includes(qLower) ||
        r.accountHolderName.toLowerCase().includes(qLower)
    );

    // Edge case 2: recipient not found.
    if (matchedRecipients.length === 0) {
      return {
        intentId,
        intentType: 'NOT_FOUND',
        replyText: `Nama "${recipientQuery}" belum ada di daftar penerima tersimpan maupun riwayat transfer kamu.`,
        payload: {
          kind: 'NOT_FOUND',
          queryName: recipientQuery,
        },
      };
    }

    // Edge case 1: several recipients match. Ask, never guess.
    if (matchedRecipients.length > 1) {
      const candidates: AssistantRecipientCandidate[] = matchedRecipients.map((r) => ({
        id: r.id,
        aliasName: r.aliasName,
        accountHolderName: r.accountHolderName,
        bankCode: r.bankCode,
        bankName: r.bankName,
        accountNumber: r.accountNumber,
        last4Digits: r.accountNumber.slice(-4),
        initials: r.initials,
      }));

      return {
        intentId,
        intentType: 'DISAMBIGUATION',
        replyText: `Ada lebih dari satu penerima yang cocok dengan "${recipientQuery}". Pilih salah satu di bawah ini:`,
        payload: {
          kind: 'DISAMBIGUATION',
          queryName: recipientQuery,
          amount,
          candidates,
        },
      };
    }

    const target = matchedRecipients[0];

    // Edge case 4a: no amount given.
    if (!amount || amount <= 0) {
      return {
        intentId,
        intentType: 'CLARIFICATION',
        replyText: `Berapa nominal yang ingin kamu transfer ke ${target.accountHolderName} (${target.bankName})?`,
        payload: null,
      };
    }

    // Edge case 3: insufficient balance, caught before the PIN screen.
    const sourceAccount =
      db.accounts.find((a) => a.id === request.preferredSourceAccountId) ?? db.accounts[0];
    const totalNeeded = amount + BI_FAST_FEE;

    if (sourceAccount.effectiveBalance < totalNeeded) {
      const alternativeSources = db.accounts.filter(
        (a) => a.id !== sourceAccount.id && a.effectiveBalance >= totalNeeded
      );
      return {
        intentId,
        intentType: 'INSUFFICIENT_BALANCE',
        replyText: `Saldo ${sourceAccount.productName} (${formatIDR(
          sourceAccount.effectiveBalance
        )}) tidak mencukupi untuk transfer ${formatIDR(amount)} + biaya admin ${formatIDR(
          BI_FAST_FEE
        )}.`,
        payload: {
          kind: 'INSUFFICIENT_BALANCE',
          requiredAmount: totalNeeded,
          availableBalance: sourceAccount.effectiveBalance,
          currentSource: sourceAccount,
          alternativeSources,
          pendingTarget: {
            type: 'TRANSFER',
            bankCode: target.bankCode,
            accountNumber: target.accountNumber,
            amount,
          },
        },
      };
    }

    // Edge case 4b: amount above 5x the average transfer.
    const avgTransfer = getAverageOutgoingTransfer(db);
    const isExtremeAmount = amount > avgTransfer * EXTREME_TRANSFER_MULTIPLIER;
    const extremeWarningText = isExtremeAmount
      ? `Nominal ini ${Math.round(amount / avgTransfer)}x lebih besar dari rata-rata transfer kamu (${formatIDR(
          avgTransfer
        )}). Pastikan tujuan dan nominal sudah benar sebelum konfirmasi.`
      : undefined;

    const inquiry = createTransferInquiryForDb(db, {
      accountHolderName: target.accountHolderName,
      bankCode: target.bankCode,
      bankName: target.bankName,
      accountNumber: target.accountNumber,
      initials: target.initials || getInitials(target.accountHolderName),
    });

    return {
      intentId,
      intentType: 'TRANSFER_INTENT',
      replyText: `Saya siapkan draf transfer ke ${target.accountHolderName}. Cek detailnya dulu sebelum lanjut ke konfirmasi & PIN ya.`,
      payload: {
        kind: 'TRANSFER_INTENT',
        inquiry,
        sourceAccount,
        amount,
        adminFee: BI_FAST_FEE,
        isExtremeAmount,
        extremeWarningText,
      },
    };
  }

  const menuReply = matchMenuShortcutReply(message);
  if (menuReply) {
    return {
      intentId,
      intentType: 'NAVIGATION',
      replyText: menuReply.replyText,
      payload:
        menuReply.shortcuts.length > 0
          ? { kind: 'NAVIGATION', shortcuts: menuReply.shortcuts }
          : null,
    };
  }

  if (FAR_OFF_TOPIC_REGEX.test(message)) {
    return {
      intentId,
      intentType: 'OUT_OF_SCOPE',
      replyText: OUT_OF_SCOPE_REPLY,
      payload: null,
    };
  }

  return {
    intentId,
    intentType: 'GENERAL_HELP',
    replyText:
      'Coba tulis seperti "transfer ke Siti 200rb", "isi GoPay 100rb", atau "bayar listrik rumah". Mau cek pengeluaran juga bisa, misalnya "bulan ini habis berapa buat makan?"',
    payload: null,
  };
}
