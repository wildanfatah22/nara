import {
  ApiClientError,
  type AssistantChatRequest,
  type AssistantChatResponse,
  type AssistantTopupBillExecuteRequest,
  type AuthSessionData,
  type BankItem,
  type BiometricLoginRequest,
  type CategoryTransactionsData,
  type CategoryTransactionsParams,
  type EwalletSummaryItem,
  type FinancialRecapCategory,
  type FinancialRecapData,
  type FinancialRecapParams,
  type GetRecipientsParams,
  type GrowthOverviewData,
  type InsightFeedbackData,
  type InsightFeedbackRequest,
  type InsightHighlightData,
  type LoginRequest,
  type PromoItem,
  type PromoPlacement,
  type QuestItem,
  type RecapSettingsData,
  type RecipientsListData,
  type RecurringScheduleCreateRequest,
  type RecurringScheduleItem,
  type RefreshTokenData,
  type RefreshTokenRequest,
  type RewardsWalletData,
  type SaveRecipientData,
  type SaveRecipientRequest,
  type SplitBillCreateRequest,
  type SplitBillRecord,
  type TransactionHistoryData,
  type TransactionHistoryFilter,
  type TransactionStatusType,
  type TransferExecuteRequest,
  type TransferInquiryData,
  type TransferInquiryRequest,
  type TransferReceiptData,
  type VoucherItem,
  type WondrApiService,
} from '@/services/api/types';
import { formatWIBTimestamp, getInitials, maskAccountNumber } from '@/utils/formatters';
import {
  MAX_RECIPIENT_ALIAS_LENGTH,
  validateAccountNumber,
  validateRecipientAlias,
} from '@/utils/validators';
import {
  createInitialMockDb,
  DEMO_PIN,
  EXPENSE_CATEGORY_META,
  INCOME_CATEGORY_META,
  MAX_SAVED_RECIPIENTS,
  type MockDbState,
} from './mockDb';
import {
  createTransferInquiryForDb,
  processAssistantChat,
} from './assistantEngine';

const SIMULATED_LATENCY_MS = 350;
const MAX_PIN_ATTEMPTS = 3;
const PIN_LOCK_DURATION_MS = 15 * 60 * 1000;

const PERIOD_LABELS: Record<string, string> = {
  '2026-11': '1 Nov 2026 - 27 Nov 2026',
  '2026-10': '1 Okt 2026 - 31 Okt 2026',
  '2026-09': '1 Sep 2026 - 30 Sep 2026',
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function formatShortDateLabel(iso: string): string {
  const wib = formatWIBTimestamp(iso);
  return wib.split(' · ')[0] ?? '26 Nov 2026';
}

const FULL_MONTHS_ID: Record<string, string> = {
  Jan: 'Januari',
  Feb: 'Februari',
  Mar: 'Maret',
  Apr: 'April',
  Mei: 'Mei',
  Jun: 'Juni',
  Jul: 'Juli',
  Agu: 'Agustus',
  Sep: 'September',
  Okt: 'Oktober',
  Nov: 'November',
  Des: 'Desember',
};

function formatFullDateLabel(shortDate: string): string {
  const parts = shortDate.split(' ');
  if (parts.length !== 3) return shortDate;
  return `${parts[0]} ${FULL_MONTHS_ID[parts[1]] ?? parts[1]} ${parts[2]}`;
}

function getStatusLabel(status: TransactionStatusType): string {
  switch (status) {
    case 'PENDING':
      return 'Dalam Proses';
    case 'FAILED':
      return 'Gagal';
    case 'SUCCESS':
    default:
      return 'Berhasil';
  }
}

export class MockApiService implements WondrApiService {
  private db: MockDbState = createInitialMockDb();

  reset(): void {
    this.db = createInitialMockDb();
  }

  private getPeriodLabel(period: string): string {
    return PERIOD_LABELS[period] ?? '1 Nov 2026 - 27 Nov 2026';
  }

  private getAccountFilterLabel(accountIds: string[]): string {
    if (accountIds.length === 0 || accountIds.length >= this.db.accounts.length) {
      return 'Semua tabungan & giro rupiah';
    }
    return `${accountIds.length} tabungan & giro rupiah`;
  }

  private filterTransactions(period: string, accountIds: string[]) {
    const useAll = accountIds.length === 0;
    return this.db.transactions.filter(
      (tx) => tx.period === period && (useAll || accountIds.includes(tx.accountId))
    );
  }

  async login(payload: LoginRequest): Promise<AuthSessionData> {
    await delay(SIMULATED_LATENCY_MS);
    if (payload.pin !== DEMO_PIN) {
      throw new ApiClientError(
        'PIN login tidak valid. Gunakan 123456 untuk mode demo.',
        401,
        'INVALID_PIN'
      );
    }
    return {
      accessToken: `mock-access-${Date.now()}`,
      refreshToken: `mock-refresh-${Date.now()}`,
      expiresIn: 3600,
      user: clone(this.db.user),
    };
  }

  async biometricLogin(_payload: BiometricLoginRequest): Promise<AuthSessionData> {
    await delay(SIMULATED_LATENCY_MS);
    return {
      accessToken: `mock-bio-access-${Date.now()}`,
      refreshToken: `mock-bio-refresh-${Date.now()}`,
      expiresIn: 3600,
      user: clone(this.db.user),
    };
  }

  async refreshToken(_payload: RefreshTokenRequest): Promise<RefreshTokenData> {
    await delay(150);
    return {
      accessToken: `mock-access-refreshed-${Date.now()}`,
      refreshToken: `mock-refresh-rotated-${Date.now()}`,
    };
  }

  async logout(): Promise<void> {
    await delay(150);
  }

  async getPromos(placement: PromoPlacement): Promise<PromoItem[]> {
    await delay(200);
    return clone(placement === 'prelogin' ? this.db.preloginPromos : this.db.dashboardPromos);
  }

  async getAccounts() {
    await delay(250);
    return clone(this.db.accounts);
  }

  async getEwalletSummaries(): Promise<EwalletSummaryItem[]> {
    await delay(200);
    return clone(this.db.ewallets);
  }

  async getInsightHighlight(): Promise<InsightHighlightData> {
    await delay(300);
    return clone(this.db.insightHighlight);
  }

  async submitInsightFeedback(
    id: string,
    payload: InsightFeedbackRequest
  ): Promise<InsightFeedbackData> {
    await delay(200);
    if (this.db.insightHighlight.id === id) {
      this.db.insightHighlight.userFeedback = payload.feedback;
    }
    return {
      id,
      userFeedback: payload.feedback,
    };
  }

  async getFinancialRecap(params: FinancialRecapParams): Promise<FinancialRecapData> {
    await delay(250);
    const filtered = this.filterTransactions(params.period, params.accountIds);

    const totalIncome = filtered
      .filter((tx) => tx.type === 'INCOME')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const totalExpense = filtered
      .filter((tx) => tx.type === 'EXPENSE')
      .reduce((sum, tx) => sum + tx.amount, 0);

    const metas = params.type === 'EXPENSE' ? EXPENSE_CATEGORY_META : INCOME_CATEGORY_META;
    const typeTx = filtered.filter((tx) => tx.type === params.type);
    const totalForType = params.type === 'EXPENSE' ? totalExpense : totalIncome;

    const categories: FinancialRecapCategory[] = metas
      .map((meta) => {
        const catTx = typeTx.filter((tx) => tx.categoryCode === meta.code);
        const amount = catTx.reduce((sum, tx) => sum + tx.amount, 0);
        const percentage =
          totalForType > 0 ? Number(((amount / totalForType) * 100).toFixed(1)) : 0;
        return {
          code: meta.code,
          name: meta.name,
          amount,
          percentage,
          transactionCount: catTx.length,
          color: meta.color,
          iconKey: meta.iconKey,
        };
      })
      .filter((c) => c.transactionCount > 0)
      .sort((a, b) => b.amount - a.amount);

    return {
      period: params.period,
      periodLabel: this.getPeriodLabel(params.period),
      accountFilterLabel: this.getAccountFilterLabel(params.accountIds),
      totalIncome,
      totalExpense,
      netDifference: totalIncome - totalExpense,
      activeType: params.type,
      categories,
    };
  }

  async getRecapCategoryTransactions(
    params: CategoryTransactionsParams
  ): Promise<CategoryTransactionsData> {
    await delay(250);
    const metas = params.type === 'EXPENSE' ? EXPENSE_CATEGORY_META : INCOME_CATEGORY_META;
    const meta = metas.find((m) => m.code === params.categoryCode) ?? {
      code: params.categoryCode,
      name: params.categoryCode,
      color: '#FF6B18',
      iconKey: 'transfer_out',
    };

    const items = this.filterTransactions(params.period, params.accountIds)
      .filter((tx) => tx.type === params.type && tx.categoryCode === params.categoryCode)
      .sort((a, b) => b.date.localeCompare(a.date));

    const totalAmount = items.reduce((sum, tx) => sum + tx.amount, 0);

    return {
      categoryCode: meta.code,
      categoryName: meta.name,
      iconKey: meta.iconKey,
      color: meta.color,
      periodLabel: this.getPeriodLabel(params.period),
      totalAmount,
      transactionCount: items.length,
      items: clone(items),
    };
  }

  async getRecapSettings(): Promise<RecapSettingsData> {
    await delay(150);
    return clone(this.db.recapSettings);
  }

  async updateRecapSettings(payload: RecapSettingsData): Promise<RecapSettingsData> {
    await delay(200);
    this.db.recapSettings = clone(payload);
    return clone(this.db.recapSettings);
  }

  async getTransactionHistory(
    filter: TransactionHistoryFilter
  ): Promise<TransactionHistoryData> {
    await delay(280);

    const hasAdvancedFilter =
      filter.sourceIds.length > 0 ||
      filter.periodPreset !== null ||
      filter.methods.length > 0 ||
      filter.statuses.length > 0;

    // Reference "today" for mock preset filtering matching mock dataset
    const refNow = new Date('2026-11-27T23:59:59+07:00').getTime();

    const filtered = this.db.transactions
      .filter((tx) => {
        if (!hasAdvancedFilter && filter.monthKey && tx.period !== filter.monthKey) {
          return false;
        }
        if (filter.sourceIds.length > 0 && !filter.sourceIds.includes(tx.accountId)) {
          return false;
        }
        if (filter.methods.length > 0 && !filter.methods.includes(tx.methodLabel)) {
          return false;
        }
        if (filter.statuses.length > 0 && !filter.statuses.includes(tx.status)) {
          return false;
        }
        if (filter.periodPreset) {
          const txTime = new Date(tx.date).getTime();
          const txDateStr = tx.date.slice(0, 10);
          if (filter.periodPreset === 'TODAY') {
            if (txDateStr !== '2026-11-27' && txDateStr !== new Date().toISOString().slice(0, 10)) {
              return false;
            }
          } else if (filter.periodPreset === 'LAST_7_DAYS') {
            if (refNow - txTime > 7 * 24 * 60 * 60 * 1000) return false;
          } else if (filter.periodPreset === 'LAST_30_DAYS') {
            if (refNow - txTime > 30 * 24 * 60 * 60 * 1000) return false;
          } else if (filter.periodPreset === 'LAST_3_MONTHS') {
            if (refNow - txTime > 92 * 24 * 60 * 60 * 1000) return false;
          } else if (
            filter.periodPreset === 'CUSTOM' &&
            filter.customStartDate &&
            filter.customEndDate
          ) {
            if (txDateStr < filter.customStartDate || txDateStr > filter.customEndDate) {
              return false;
            }
          }
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((tx) => ({
        id: tx.id,
        accountId: tx.accountId,
        date: tx.date,
        dateGroupLabel: formatFullDateLabel(tx.dateLabel),
        title: tx.title,
        subtitle: tx.subtitle,
        methodLabel: tx.methodLabel,
        status: tx.status,
        statusLabel: getStatusLabel(tx.status),
        type: tx.type,
        amount: tx.amount,
      }));

    return {
      items: filtered,
      availableSources: clone(this.db.fundingSources),
    };
  }

  async getGrowthOverview(): Promise<GrowthOverviewData> {
    await delay(250);
    return clone(this.db.growth);
  }

  async getRecipients(params: GetRecipientsParams): Promise<RecipientsListData> {
    await delay(200);
    const query = (params.q ?? '').trim().toLowerCase();
    const savedCount = this.db.recipients.filter((r) => r.isSaved).length;

    let filtered = this.db.recipients.filter((item) =>
      params.tab === 'saved' ? item.isSaved : item.lastTransferredAt !== null
    );

    if (query) {
      filtered = filtered.filter(
        (item) =>
          item.aliasName.toLowerCase().includes(query) ||
          item.accountHolderName.toLowerCase().includes(query) ||
          item.accountNumber.includes(query) ||
          item.bankName.toLowerCase().includes(query)
      );
    }

    if (params.tab === 'saved') {
      filtered.sort((a, b) => a.aliasName.localeCompare(b.aliasName));
    } else {
      filtered.sort((a, b) =>
        (b.lastTransferredAt ?? '').localeCompare(a.lastTransferredAt ?? '')
      );
    }

    return {
      savedLimit: MAX_SAVED_RECIPIENTS,
      savedCount,
      items: clone(filtered),
    };
  }

  async saveRecipient(payload: SaveRecipientRequest): Promise<SaveRecipientData> {
    await delay(250);
    const aliasError = validateRecipientAlias(payload.aliasName);
    if (aliasError) {
      throw new ApiClientError(aliasError, 400, 'VALIDATION_ERROR');
    }

    const savedCount = this.db.recipients.filter((r) => r.isSaved).length;
    const existing = this.db.recipients.find(
      (r) => r.bankCode === payload.bankCode && r.accountNumber === payload.accountNumber
    );

    if (!existing && savedCount >= MAX_SAVED_RECIPIENTS) {
      throw new ApiClientError(
        `Maksimal ${MAX_SAVED_RECIPIENTS} penerima tersimpan sudah tercapai.`,
        400,
        'VALIDATION_ERROR'
      );
    }

    const bank = this.db.banks.find((b) => b.bankCode === payload.bankCode);
    const trimmedAlias = payload.aliasName.trim().slice(0, MAX_RECIPIENT_ALIAS_LENGTH);

    if (existing) {
      existing.aliasName = trimmedAlias;
      existing.isSaved = true;
      return {
        id: existing.id,
        aliasName: existing.aliasName,
        bankCode: existing.bankCode,
        bankName: existing.bankName,
        accountNumber: existing.accountNumber,
        isSaved: true,
      };
    }

    const newRecipient = {
      id: `rcp_${Date.now()}`,
      aliasName: trimmedAlias,
      accountHolderName: trimmedAlias.toUpperCase(),
      initials: getInitials(trimmedAlias),
      bankCode: payload.bankCode,
      bankName: bank?.shortName ?? 'BANK LAIN',
      accountNumber: payload.accountNumber,
      isSaved: true,
      isFavorite: false,
      lastTransferredAt: null,
    };
    this.db.recipients.unshift(newRecipient);

    return {
      id: newRecipient.id,
      aliasName: newRecipient.aliasName,
      bankCode: newRecipient.bankCode,
      bankName: newRecipient.bankName,
      accountNumber: newRecipient.accountNumber,
      isSaved: true,
    };
  }

  async getBanks(): Promise<BankItem[]> {
    await delay(150);
    return clone(this.db.banks);
  }

  async inquiryTransfer(payload: TransferInquiryRequest): Promise<TransferInquiryData> {
    await delay(300);

    let accountHolderName = 'NASABAH WONDR DEMO';
    let bankCode = '009';
    let bankName = 'BNI';
    let accountNumber = '';

    if (payload.type === 'ACCOUNT') {
      const accErr = validateAccountNumber(payload.accountNumber);
      if (accErr) {
        throw new ApiClientError(accErr, 400, 'VALIDATION_ERROR');
      }
      accountNumber = payload.accountNumber.replace(/\s+/g, '');
      bankCode = payload.bankCode;
      const bank = this.db.banks.find((b) => b.bankCode === bankCode);
      if (!bank) {
        throw new ApiClientError('Bank tujuan tidak ditemukan.', 404, 'RECIPIENT_NOT_FOUND');
      }
      bankName = bank.shortName;

      const known = this.db.recipients.find(
        (r) => r.bankCode === bankCode && r.accountNumber === accountNumber
      );
      if (known) {
        accountHolderName = known.accountHolderName;
      }
    } else {
      const proxy = payload.proxyValue.trim();
      if (proxy.length < 6) {
        throw new ApiClientError('Nomor HP atau email tidak valid.', 400, 'VALIDATION_ERROR');
      }
      accountNumber = proxy;
      bankCode = '009';
      bankName = 'BI-FAST PROXY';
      accountHolderName = 'PENERIMA PROXY BI-FAST';
    }

    const inquiryToken = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const expiresAtMs = Date.now() + 5 * 60 * 1000;
    const recipient = {
      accountHolderName,
      bankCode,
      bankName,
      accountNumber,
      initials: getInitials(accountHolderName),
    };

    this.db.inquiries.set(inquiryToken, {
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
        { code: 'BI_FAST', label: 'Transfer BI Fast (Rp2.500)', adminFee: 2500 },
        { code: 'REALTIME_ONLINE', label: 'Transfer Online (Rp6.500)', adminFee: 6500 },
      ],
      purposes: [
        { code: 'OTHERS', label: 'Lainnya' },
        { code: 'TRANSFER_OF_WEALTH', label: 'Pemindahan Dana' },
        { code: 'PURCHASE', label: 'Pembelian Barang/Jasa' },
      ],
    };
  }

  private verifyPinOrThrow(pin: string): void {
    if (this.db.pinLockedUntil && Date.now() < this.db.pinLockedUntil) {
      throw new ApiClientError(
        'PIN kamu diblokir sementara karena 3 kali salah input. Coba lagi nanti.',
        423,
        'PIN_LOCKED',
        { lockedUntil: new Date(this.db.pinLockedUntil).toISOString() }
      );
    }

    if (pin !== DEMO_PIN) {
      this.db.failedPinAttempts += 1;
      const remaining = MAX_PIN_ATTEMPTS - this.db.failedPinAttempts;
      if (remaining <= 0) {
        this.db.pinLockedUntil = Date.now() + PIN_LOCK_DURATION_MS;
        this.db.failedPinAttempts = 0;
        throw new ApiClientError(
          'PIN kamu diblokir sementara karena 3 kali salah input. Coba lagi dalam 15 menit.',
          423,
          'PIN_LOCKED',
          { lockedUntil: new Date(this.db.pinLockedUntil).toISOString() }
        );
      }
      throw new ApiClientError(
        `PIN yang kamu masukkan salah. Sisa percobaan: ${remaining} kali.`,
        401,
        'INVALID_PIN',
        { remainingAttempts: remaining }
      );
    }

    this.db.failedPinAttempts = 0;
    this.db.pinLockedUntil = null;
  }

  async executeTransfer(
    payload: TransferExecuteRequest,
    idempotencyKey: string
  ): Promise<TransferReceiptData> {
    await delay(450);

    const cached = this.db.idempotencyCache.get(idempotencyKey);
    if (cached) {
      return clone(cached);
    }

    this.verifyPinOrThrow(payload.pin);

    const inquiry = this.db.inquiries.get(payload.inquiryToken);
    if (!inquiry || inquiry.used || Date.now() > inquiry.expiresAt) {
      throw new ApiClientError(
        'Sesi detail transfer sudah kedaluwarsa. Silakan ulangi proses transfer.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const source = this.db.accounts.find((a) => a.id === payload.sourceAccountId);
    if (!source) {
      throw new ApiClientError('Rekening sumber tidak ditemukan.', 403, 'FORBIDDEN');
    }

    const adminFee = payload.transferMethod === 'BI_FAST' ? 2500 : 6500;
    if (!Number.isInteger(payload.amount) || payload.amount <= 0) {
      throw new ApiClientError('Nominal transfer tidak valid.', 400, 'VALIDATION_ERROR');
    }

    const totalAmount = payload.amount + adminFee;
    if (source.effectiveBalance < totalAmount) {
      throw new ApiClientError(
        'Saldo efektif kamu tidak mencukupi untuk transaksi ini.',
        422,
        'INSUFFICIENT_BALANCE'
      );
    }

    inquiry.used = true;
    source.effectiveBalance -= totalAmount;

    const nowIso = new Date().toISOString();

    // Record transaction in Insight & History ledger
    this.db.transactions.unshift({
      id: `tx_${Date.now()}`,
      accountId: source.id,
      period: '2026-11',
      date: nowIso,
      dateLabel: formatShortDateLabel(nowIso),
      type: 'EXPENSE',
      categoryCode: 'OUTGOING_TRANSFER',
      categoryName: 'Uang keluar',
      title: 'Transfer',
      subtitle: `${inquiry.recipient.bankName} · ${inquiry.recipient.accountHolderName}`,
      methodLabel: 'Transfer',
      status: 'SUCCESS',
      amount: totalAmount,
    });

    const existingRecipient = this.db.recipients.find(
      (r) =>
        r.bankCode === inquiry.recipient.bankCode &&
        r.accountNumber === inquiry.recipient.accountNumber
    );
    if (existingRecipient) {
      existingRecipient.lastTransferredAt = nowIso;
    } else {
      this.db.recipients.unshift({
        id: `rcp_${Date.now()}`,
        aliasName: inquiry.recipient.accountHolderName,
        accountHolderName: inquiry.recipient.accountHolderName,
        initials: inquiry.recipient.initials,
        bankCode: inquiry.recipient.bankCode,
        bankName: inquiry.recipient.bankName,
        accountNumber: inquiry.recipient.accountNumber,
        isSaved: false,
        isFavorite: false,
        lastTransferredAt: nowIso,
      });
    }

    const refId = `${Date.now()}${Math.floor(1000000 + Math.random() * 8999999)}`;
    const receipt: TransferReceiptData = {
      refId,
      status: 'SUCCESS',
      timestamp: nowIso,
      formattedTimestamp: formatWIBTimestamp(nowIso),
      amount: payload.amount,
      adminFee,
      totalAmount,
      recipient: {
        accountHolderName: inquiry.recipient.accountHolderName,
        bankName: inquiry.recipient.bankName,
        accountNumber: inquiry.recipient.accountNumber,
        isSaved: existingRecipient?.isSaved ?? false,
      },
      sourceAccount: {
        productName: source.productName,
        maskedAccountNumber: maskAccountNumber(source.accountNumber),
        remainingBalance: source.effectiveBalance,
      },
    };

    this.db.idempotencyCache.set(idempotencyKey, receipt);
    return clone(receipt);
  }

  async sendAssistantMessage(
    payload: AssistantChatRequest
  ): Promise<AssistantChatResponse> {
    await delay(380);
    return clone(processAssistantChat(this.db, payload));
  }

  async executeAssistantTopupBill(
    payload: AssistantTopupBillExecuteRequest,
    idempotencyKey: string
  ): Promise<TransferReceiptData> {
    await delay(450);

    const cached = this.db.idempotencyCache.get(idempotencyKey);
    if (cached) {
      return clone(cached);
    }

    this.verifyPinOrThrow(payload.pin);

    const option = this.db.topupBillOptions.find((o) => o.id === payload.optionId);
    if (!option) {
      throw new ApiClientError('Produk atau tagihan tidak ditemukan.', 404, 'RECIPIENT_NOT_FOUND');
    }

    const source = this.db.accounts.find((a) => a.id === payload.sourceAccountId);
    if (!source) {
      throw new ApiClientError('Rekening sumber tidak ditemukan.', 403, 'FORBIDDEN');
    }

    if (!Number.isInteger(payload.amount) || payload.amount <= 0) {
      throw new ApiClientError('Nominal pembayaran tidak valid.', 400, 'VALIDATION_ERROR');
    }

    const totalAmount = payload.amount + option.adminFee;
    if (source.effectiveBalance < totalAmount) {
      throw new ApiClientError(
        'Saldo efektif kamu tidak mencukupi untuk transaksi ini.',
        422,
        'INSUFFICIENT_BALANCE'
      );
    }

    source.effectiveBalance -= totalAmount;

    if (option.providerCode === 'GOPAY') {
      const gopay = this.db.ewallets.find((w) => w.providerCode === 'GOPAY');
      if (gopay && gopay.balance !== null) {
        gopay.balance += payload.amount;
      }
    }

    const nowIso = new Date().toISOString();
    const isEwallet = option.category === 'EWALLET';

    this.db.transactions.unshift({
      id: `tx_${Date.now()}`,
      accountId: source.id,
      period: '2026-11',
      date: nowIso,
      dateLabel: formatShortDateLabel(nowIso),
      type: 'EXPENSE',
      categoryCode: isEwallet ? 'TOPUP' : 'LOAN',
      categoryName: isEwallet ? 'Top-up' : 'Bayar & Beli',
      title: isEwallet ? 'E-Wallet' : 'Bayar & Beli',
      subtitle: `${option.providerName} · ${option.customerId}`,
      methodLabel: isEwallet ? 'E-Wallet' : 'Bayar & Beli',
      status: 'SUCCESS',
      amount: totalAmount,
    });

    const refId = `${Date.now()}${Math.floor(1000000 + Math.random() * 8999999)}`;
    const receipt: TransferReceiptData = {
      refId,
      status: 'SUCCESS',
      timestamp: nowIso,
      formattedTimestamp: formatWIBTimestamp(nowIso),
      amount: payload.amount,
      adminFee: option.adminFee,
      totalAmount,
      recipient: {
        accountHolderName: option.customerLabel,
        bankName: option.providerName,
        accountNumber: option.customerId,
        isSaved: true,
      },
      sourceAccount: {
        productName: source.productName,
        maskedAccountNumber: maskAccountNumber(source.accountNumber),
        remainingBalance: source.effectiveBalance,
      },
    };

    this.db.idempotencyCache.set(idempotencyKey, receipt);
    return clone(receipt);
  }

  async createSplitBill(payload: SplitBillCreateRequest): Promise<SplitBillRecord> {
    await delay(260);
    const id = `sb_${Date.now()}`;
    const record: SplitBillRecord = {
      id,
      shareLink: `https://wondr.example.com/split/${id}`,
      merchantName: payload.merchantName,
      totalAmount: payload.totalAmount,
      participants: clone(payload.participants),
      createdAt: new Date().toISOString(),
    };
    this.db.splitBills.unshift(record);
    return clone(record);
  }

  async getRecurringSchedules(): Promise<RecurringScheduleItem[]> {
    await delay(150);
    return clone(this.db.recurringSchedules);
  }

  async createRecurringSchedule(
    payload: RecurringScheduleCreateRequest
  ): Promise<RecurringScheduleItem> {
    await delay(250);
    const created: RecurringScheduleItem = {
      id: `rec_${Date.now()}`,
      recipientId: payload.recipientId,
      recipientName: payload.recipientName,
      bankCode: payload.bankCode,
      bankName: payload.bankName,
      accountNumber: payload.accountNumber,
      amount: payload.amount,
      title: payload.title,
      schedulePattern: payload.schedulePattern,
      scheduleLabel: payload.scheduleLabel,
      nextDueDateLabel: payload.nextDueDateLabel,
      status: 'PENDING_APPROVAL',
    };
    this.db.recurringSchedules.unshift(created);
    return clone(created);
  }

  async deleteRecurringSchedule(id: string): Promise<void> {
    await delay(150);
    this.db.recurringSchedules = this.db.recurringSchedules.filter((s) => s.id !== id);
  }

  async prepareRecurringExecution(scheduleId: string) {
    await delay(250);
    const sched = this.db.recurringSchedules.find((s) => s.id === scheduleId);
    if (!sched) {
      throw new ApiClientError('Jadwal rutin tidak ditemukan.', 404, 'RECIPIENT_NOT_FOUND');
    }
    const sourceAccount = this.db.accounts[0];
    const inquiry = createTransferInquiryForDb(this.db, {
      accountHolderName: sched.recipientName,
      bankCode: sched.bankCode,
      bankName: sched.bankName,
      accountNumber: sched.accountNumber,
      initials: getInitials(sched.recipientName),
    });

    return {
      kind: 'TRANSFER_INTENT' as const,
      inquiry,
      sourceAccount,
      amount: sched.amount,
      adminFee: 2500,
      isExtremeAmount: false,
    };
  }

  async getRewardsWallet(): Promise<RewardsWalletData> {
    await delay(180);
    return {
      quests: clone(this.db.quests),
      badges: clone(this.db.badges),
      vouchers: clone(this.db.vouchers),
    };
  }

  async acceptQuest(questId: string): Promise<QuestItem> {
    await delay(220);
    const quest = this.db.quests.find((q) => q.id === questId);
    if (!quest) {
      throw new ApiClientError('Quest tidak ditemukan.', 404, 'RECIPIENT_NOT_FOUND');
    }
    quest.status = 'ACTIVE';
    return clone(quest);
  }

  async claimQuestReward(questId: string): Promise<RewardsWalletData> {
    await delay(260);
    const quest = this.db.quests.find((q) => q.id === questId);
    if (!quest) {
      throw new ApiClientError('Quest tidak ditemukan.', 404, 'RECIPIENT_NOT_FOUND');
    }
    if (quest.currentSpend > quest.targetLimit) {
      throw new ApiClientError(
        'Pengeluaran masih melebihi batas target quest.',
        422,
        'VALIDATION_ERROR'
      );
    }

    quest.status = 'CLAIMED';

    const badge = this.db.badges.find((b) => b.title === quest.rewardBadgeTitle);
    if (badge) {
      badge.unlocked = true;
      badge.unlockedAtLabel = '27 Nov 2026';
    }

    const voucherExists = this.db.vouchers.some(
      (v) => v.title === quest.rewardVoucherTitle
    );
    if (!voucherExists) {
      this.db.vouchers.unshift({
        id: `vch_${Date.now()}`,
        title: quest.rewardVoucherTitle,
        merchantScope: 'Pembayaran QRIS & Merchant Rekanan',
        discountAmount: quest.rewardDiscountAmount,
        expiryLabel: 'Berlaku s.d. 31 Des 2026',
        status: 'AVAILABLE',
      });
    }

    return this.getRewardsWallet();
  }

  async redeemVoucher(voucherId: string): Promise<VoucherItem> {
    await delay(180);
    const voucher = this.db.vouchers.find((v) => v.id === voucherId);
    if (!voucher) {
      throw new ApiClientError('Voucher tidak ditemukan.', 404, 'RECIPIENT_NOT_FOUND');
    }
    voucher.status = 'USED';
    return clone(voucher);
  }
}

export const mockApiService = new MockApiService();
