import {
  ApiClientError,
  type AssistantChatRequest,
  type AssistantChatResponse,
  type AssistantTopupBillInquiryRequest,
  type AssistantTopupBillOption,
  type AssistantPrivacySettings,
  type AssistantPrivacyUpdateRequest,
  type AssistantTopupBillExecuteRequest,
  type AssistantVoiceRequest,
  type AssistantVoiceResponse,
  type AssistantVoiceTranscribeResponse,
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
  type QrisPaymentExecuteRequest,
  type QuestItem,
  type RecapSettingsData,
  type ReceiptScanResponse,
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
  type WondrWrappedData,
} from '@/services/api/types';
import { FEATURES } from '@/config/features';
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
  findOtherBniCustomerName,
  INCOME_CATEGORY_META,
  MAX_SAVED_RECIPIENTS,
  type MockDbState,
} from './mockDb';
import {
  buildTopupBillResponse,
  createTransferInquiryForDb,
  processAssistantChat,
} from './assistantEngine';
import {
  clearPersistedMockDb,
  loadPersistedMockSlice,
  savePersistedMockDb,
} from './mockPersistence';
import { maskPhone, phoneOnFile } from '@/utils/ewalletLink';

const SIMULATED_LATENCY_MS = 350;
const MAX_PIN_ATTEMPTS = 3;
const PIN_LOCK_DURATION_MS = 15 * 60 * 1000;

const PERIOD_LABELS: Record<string, string> = {
  '2026-11': '1 Nov 2026 - 27 Nov 2026',
  '2026-10': '1 Okt 2026 - 31 Okt 2026',
  '2026-09': '1 Sep 2026 - 30 Sep 2026',
};

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new Error('ABORTED'));
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('ABORTED'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** Mirrors the backend rule: SPEND_CAP pays out only after its period, ACTION_COUNT once the target is met. */
function isQuestClaimable(quest: QuestItem): boolean {
  if (quest.status !== 'ACTIVE' && quest.status !== 'COMPLETED') return false;
  if (quest.questType === 'ACTION_COUNT') {
    return (quest.currentCount ?? 0) >= (quest.targetCount ?? 1);
  }
  return quest.remainingDays <= 0 && quest.currentSpend <= quest.targetLimit;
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
  private hydrated = false;
  private hydratingPromise: Promise<void> | null = null;

  private async ensureHydrated(): Promise<void> {
    if (this.hydrated) return;
    if (!this.hydratingPromise) {
      this.hydratingPromise = (async () => {
        const persisted = await loadPersistedMockSlice();
        if (persisted) {
          if (persisted.accounts) this.db.accounts = persisted.accounts;
          if (persisted.ewallets) this.db.ewallets = persisted.ewallets;
          if (persisted.transactions) this.db.transactions = persisted.transactions;
          if (persisted.recipients) this.db.recipients = persisted.recipients;
          if (persisted.recurringSchedules) {
            this.db.recurringSchedules = persisted.recurringSchedules;
          }
          if (persisted.splitBills) this.db.splitBills = persisted.splitBills;
          if (persisted.rpgProfile?.pinnedBadgeIds && persisted.rpgProfile.financialClass) {
            this.db.rpgProfile = persisted.rpgProfile;
          }
          if (persisted.privacySettings?.consentVersion) {
            this.db.privacySettings = persisted.privacySettings;
          }
          if (persisted.quests) this.db.quests = persisted.quests;
          if (
            Array.isArray(persisted.badges) &&
            persisted.badges.length > 0 &&
            persisted.badges.every((b) => Boolean(b.tier && b.iconKey))
          ) {
            this.db.badges = persisted.badges;
          }
          if (persisted.vouchers) this.db.vouchers = persisted.vouchers;
          if (persisted.recapSettings) this.db.recapSettings = persisted.recapSettings;
        }
        this.hydrated = true;
      })();
    }
    await this.hydratingPromise;
  }

  private persist(): void {
    void savePersistedMockDb(this.db);
  }

  private syncQuestSpend(categoryCode: string, amount: number): void {
    for (const quest of this.db.quests) {
      if (quest.categoryCode === categoryCode && quest.status !== 'CLAIMED') {
        quest.currentSpend += amount;
      }
    }
  }

  private grantXp(amount: number): void {
    const profile = this.db.rpgProfile;
    profile.xp += amount;
    while (profile.xp >= profile.nextLevelXp) {
      profile.xp -= profile.nextLevelXp;
      profile.level += 1;
      profile.nextLevelXp += 150;
    }
  }

  private advanceBadgeProgress(badgeId: string, delta = 1): void {
    const badge = this.db.badges.find((b) => b.id === badgeId);
    if (!badge) return;
    badge.progressCurrent = Math.min(badge.progressTarget, badge.progressCurrent + delta);
    if (!badge.unlocked && badge.progressCurrent >= badge.progressTarget) {
      badge.unlocked = true;
      badge.unlockedAtLabel = formatShortDateLabel(new Date().toISOString());
    }
  }

  async reset(): Promise<void> {
    this.db = createInitialMockDb();
    this.hydrated = true;
    this.hydratingPromise = null;
    await clearPersistedMockDb();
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

  async enrollBiometric(_payload: BiometricLoginRequest): Promise<void> {
    await delay(100);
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
    await this.ensureHydrated();
    await delay(250);
    return clone(this.db.accounts);
  }

  async getEwalletSummaries(): Promise<EwalletSummaryItem[]> {
    await this.ensureHydrated();
    await delay(200);
    return clone(this.db.ewallets);
  }

  async linkEwallet(providerCode: string, phoneNumber?: string): Promise<EwalletSummaryItem> {
    await this.ensureHydrated();
    await delay(600);
    const code = providerCode.toUpperCase();
    const wallet = this.db.ewallets.find((w) => w.providerCode.toUpperCase() === code);
    if (!wallet) {
      // Mirrors the backend: no row yet -> create a linked one with the typed or on-file number.
      const masked = phoneNumber ? maskPhone(phoneNumber) : phoneOnFile(this.db.ewallets, code);
      if (!masked) throw new ApiClientError('Nomor HP wajib diisi.', 400, 'VALIDATION_ERROR');
      const created: EwalletSummaryItem = {
        id: `ew_${code.toLowerCase()}_${Date.now()}`,
        providerCode: code,
        providerName: providerCode,
        isLinked: true,
        balance: 0,
        maskedPhoneNumber: masked,
      };
      this.db.ewallets.push(created);
      this.persist();
      return clone(created);
    }
    if (!wallet.isLinked) {
      wallet.isLinked = true;
      wallet.balance = 0;
      this.persist();
    }
    return clone(wallet);
  }

  async unlinkEwallet(providerCode: string): Promise<EwalletSummaryItem> {
    await this.ensureHydrated();
    await delay(400);
    const wallet = this.db.ewallets.find(
      (w) => w.providerCode.toUpperCase() === providerCode.toUpperCase()
    );
    if (!wallet) throw new ApiClientError('Akun e-wallet tidak ditemukan.', 404, 'NOT_FOUND');
    if (wallet.isLinked) {
      wallet.isLinked = false;
      wallet.balance = null;
      this.persist();
    }
    return clone(wallet);
  }

  async getInsightHighlight(): Promise<InsightHighlightData> {
    await this.ensureHydrated();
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
    await this.ensureHydrated();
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
    await this.ensureHydrated();
    await delay(200);
    this.db.recapSettings = clone(payload);
    this.persist();
    return clone(this.db.recapSettings);
  }

  async getTransactionHistory(
    filter: TransactionHistoryFilter
  ): Promise<TransactionHistoryData> {
    await this.ensureHydrated();
    await delay(280);

    const hasAdvancedFilter =
      filter.sourceIds.length > 0 ||
      filter.periodPreset !== null ||
      filter.methods.length > 0 ||
      filter.statuses.length > 0;

    // Fixed "today" so date presets line up with the mock dataset.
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
    await this.ensureHydrated();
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
      this.persist();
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
      accountHolderName:
        findOtherBniCustomerName(payload.bankCode, payload.accountNumber) ??
        trimmedAlias.toUpperCase(),
      initials: getInitials(trimmedAlias),
      bankCode: payload.bankCode,
      bankName: bank?.shortName ?? 'BANK LAIN',
      accountNumber: payload.accountNumber,
      isSaved: true,
      isFavorite: false,
      lastTransferredAt: null,
    };
    this.db.recipients.unshift(newRecipient);
    this.persist();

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
        throw new ApiClientError('Bank tujuan tidak ditemukan.', 404, 'NOT_FOUND');
      }
      bankName = bank.shortName;

      const known = this.db.recipients.find(
        (r) => r.bankCode === bankCode && r.accountNumber === accountNumber
      );
      const otherCustomerName = findOtherBniCustomerName(bankCode, accountNumber);
      if (known) {
        accountHolderName = known.accountHolderName;
      } else if (otherCustomerName) {
        accountHolderName = otherCustomerName;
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

    const adminFee =
      payload.transferMethod === 'INTERNAL'
        ? 0
        : payload.transferMethod === 'BI_FAST'
          ? 2500
          : 6500;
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
    this.syncQuestSpend('OUTGOING_TRANSFER', totalAmount);

    const nowIso = new Date().toISOString();

    // Shows up in both Insight and History.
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
    this.persist();
    return clone(receipt);
  }

  async sendAssistantMessage(
    payload: AssistantChatRequest,
    signal?: AbortSignal
  ): Promise<AssistantChatResponse> {
    await this.ensureHydrated();
    const fastPathDelay = payload.intentHint?.confidence === 'HIGH' ? 220 : 380;
    await delay(fastPathDelay, signal);
    return clone(processAssistantChat(this.db, payload));
  }

  async transcribeAssistantVoice(
    payload: AssistantVoiceRequest,
    signal?: AbortSignal
  ): Promise<AssistantVoiceTranscribeResponse> {
    await this.ensureHydrated();
    await delay(200, signal);
    const transcript =
      payload.simulatedTranscript?.trim() || 'Transfer ke Siti dua ratus ribu';
    return {
      transcript,
      durationSec: payload.durationSec,
    };
  }

  async sendAssistantVoice(
    payload: AssistantVoiceRequest,
    signal?: AbortSignal
  ): Promise<AssistantVoiceResponse> {
    await this.ensureHydrated();
    await delay(460, signal);
    const transcript =
      payload.simulatedTranscript?.trim() || 'Transfer ke Siti dua ratus ribu';
    const assistant = processAssistantChat(this.db, {
      sessionId: payload.sessionId,
      message: transcript,
      preferredSourceAccountId: payload.preferredSourceAccountId,
    });
    return {
      transcript,
      assistant: clone(assistant),
    };
  }

  async inquireTopupBill(payload: AssistantTopupBillInquiryRequest): Promise<AssistantChatResponse> {
    await this.ensureHydrated();
    await delay(400);
    const wallet = this.db.ewallets.find((w) => w.id === payload.ewalletAccountId && w.isLinked);
    if (!wallet) throw new ApiClientError('Akun e-wallet tidak ditemukan.', 404, 'NOT_FOUND');
    const option: AssistantTopupBillOption = this.db.topupBillOptions.find(
      (o) => o.id === wallet.id
    ) ?? {
      id: payload.ewalletAccountId,
      category: 'EWALLET',
      providerCode: wallet.providerCode,
      providerName: wallet.providerName,
      customerId: '081200001111',
      customerLabel: `${wallet.providerName} (081200001111)`,
      billAmount: null,
      adminFee: 1500,
    };
    // Mock execute looks options up by id; make a freshly linked wallet payable too.
    if (!this.db.topupBillOptions.some((o) => o.id === option.id)) {
      this.db.topupBillOptions.push(option);
    }
    return buildTopupBillResponse(this.db, option, payload.amount, payload.sourceAccountId);
  }

  async executeAssistantTopupBill(
    payload: AssistantTopupBillExecuteRequest,
    idempotencyKey: string
  ): Promise<TransferReceiptData> {
    await this.ensureHydrated();
    await delay(450);

    const cached = this.db.idempotencyCache.get(idempotencyKey);
    if (cached) {
      return clone(cached);
    }

    this.verifyPinOrThrow(payload.pin);

    const option = this.db.topupBillOptions.find((o) => o.id === payload.optionId);
    if (!option) {
      throw new ApiClientError('Produk atau tagihan tidak ditemukan.', 404, 'NOT_FOUND');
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
    const isEwallet = option.category === 'EWALLET';
    this.syncQuestSpend(isEwallet ? 'TOPUP' : 'LOAN', totalAmount);

    if (option.providerCode === 'GOPAY') {
      const gopay = this.db.ewallets.find((w) => w.providerCode === 'GOPAY');
      if (gopay && gopay.balance !== null) {
        gopay.balance += payload.amount;
      }
    }

    const nowIso = new Date().toISOString();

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
    this.persist();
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
    this.grantXp(30);
    this.advanceBadgeProgress('bdg_split', 1);
    this.persist();
    return clone(record);
  }

  async getRecurringSchedules(): Promise<RecurringScheduleItem[]> {
    await this.ensureHydrated();
    await delay(150);
    return clone(this.db.recurringSchedules);
  }

  async createRecurringSchedule(
    payload: RecurringScheduleCreateRequest
  ): Promise<RecurringScheduleItem> {
    await this.ensureHydrated();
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
    this.persist();
    return clone(created);
  }

  async deleteRecurringSchedule(id: string): Promise<void> {
    await this.ensureHydrated();
    await delay(150);
    this.db.recurringSchedules = this.db.recurringSchedules.filter((s) => s.id !== id);
    this.persist();
  }

  async prepareRecurringExecution(scheduleId: string) {
    await delay(250);
    const sched = this.db.recurringSchedules.find((s) => s.id === scheduleId);
    if (!sched) {
      throw new ApiClientError('Jadwal rutin tidak ditemukan.', 404, 'NOT_FOUND');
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
    await this.ensureHydrated();
    await delay(180);
    this.db.quests.forEach((q) => (q.claimable = isQuestClaimable(q)));
    return {
      profile: clone(this.db.rpgProfile),
      quests: clone(this.db.quests),
      badges: clone(this.db.badges),
      vouchers: clone(this.db.vouchers),
    };
  }

  async acceptQuest(questId: string): Promise<QuestItem> {
    await this.ensureHydrated();
    await delay(220);
    const quest = this.db.quests.find((q) => q.id === questId);
    if (!quest) {
      throw new ApiClientError('Quest tidak ditemukan.', 404, 'NOT_FOUND');
    }
    quest.status = 'ACTIVE';
    quest.claimable = isQuestClaimable(quest);
    this.persist();
    return clone(quest);
  }

  async claimQuestReward(questId: string): Promise<RewardsWalletData> {
    await this.ensureHydrated();
    await delay(260);
    const quest = this.db.quests.find((q) => q.id === questId);
    if (!quest) {
      throw new ApiClientError('Quest tidak ditemukan.', 404, 'NOT_FOUND');
    }
    if (!isQuestClaimable(quest)) {
      throw new ApiClientError(
        quest.currentSpend > quest.targetLimit
          ? 'Pengeluaran masih melebihi batas target quest.'
          : 'Quest hemat baru bisa diklaim setelah periodenya berakhir.',
        422,
        'VALIDATION_ERROR'
      );
    }

    quest.status = 'CLAIMED';
    quest.claimable = false;
    this.grantXp(150);

    const badge = this.db.badges.find((b) => b.title === quest.rewardBadgeTitle);
    if (badge) {
      badge.progressCurrent = badge.progressTarget;
      badge.unlocked = true;
      badge.unlockedAtLabel = formatShortDateLabel(new Date().toISOString());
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

    this.persist();
    return this.getRewardsWallet();
  }

  async redeemVoucher(voucherId: string): Promise<VoucherItem> {
    await this.ensureHydrated();
    await delay(180);
    const voucher = this.db.vouchers.find((v) => v.id === voucherId);
    if (!voucher) {
      throw new ApiClientError('Voucher tidak ditemukan.', 404, 'NOT_FOUND');
    }
    voucher.status = 'USED';
    this.persist();
    return clone(voucher);
  }

  async updatePinnedBadges(pinnedBadgeIds: string[]): Promise<RewardsWalletData> {
    await this.ensureHydrated();
    await delay(180);
    if (pinnedBadgeIds.length > 3) {
      throw new ApiClientError(
        'Maksimal 3 badge favorit yang dapat dipajang di profil.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const uniqueIds = Array.from(new Set(pinnedBadgeIds));
    for (const id of uniqueIds) {
      const found = this.db.badges.find((b) => b.id === id);
      if (!found || !found.unlocked) {
        throw new ApiClientError(
          'Hanya badge yang sudah terbuka yang bisa dipajang.',
          400,
          'VALIDATION_ERROR'
        );
      }
    }

    this.db.rpgProfile.pinnedBadgeIds = uniqueIds;
    this.persist();
    return this.getRewardsWallet();
  }

  async getWondrWrapped(period = '2026-11'): Promise<WondrWrappedData> {
    await this.ensureHydrated();
    await delay(260);

    // Consent only applies while the Privacy Vault is shown in the app (see FEATURES).
    if (FEATURES.privacyVault && !this.db.privacySettings.allowWrappedAnalytics) {
      throw new ApiClientError(
        'Akses wondr Wrapped dinonaktifkan di AI Privacy Vault.',
        403,
        'FORBIDDEN'
      );
    }

    const periodTx = this.db.transactions.filter(
      (tx) => tx.period === period && tx.status === 'SUCCESS'
    );
    const activeDaysCount = new Set(periodTx.map((tx) => tx.date.slice(0, 10))).size;
    const expenseTx = periodTx.filter((tx) => tx.type === 'EXPENSE');
    const totalExpense = expenseTx.reduce((sum, tx) => sum + tx.amount, 0);

    const catAgg = new Map<
      string,
      { code: string; name: string; totalAmount: number; transactionCount: number }
    >();
    for (const tx of expenseTx) {
      const prev = catAgg.get(tx.categoryCode) ?? {
        code: tx.categoryCode,
        name: tx.categoryName,
        totalAmount: 0,
        transactionCount: 0,
      };
      prev.totalAmount += tx.amount;
      prev.transactionCount += 1;
      catAgg.set(tx.categoryCode, prev);
    }
    const sortedCats = Array.from(catAgg.values()).sort(
      (a, b) => b.totalAmount - a.totalAmount
    );
    const topCat = sortedCats[0] ?? {
      code: 'FOOD_BEVERAGE',
      name: 'Makanan & minuman',
      totalAmount: 0,
      transactionCount: 0,
    };

    const merchantAgg = new Map<
      string,
      { name: string; visitCount: number; totalAmount: number; favoriteCategory: string }
    >();
    for (const tx of expenseTx.filter(
      (t) =>
        t.methodLabel === 'QRIS' ||
        t.categoryCode === 'FOOD_BEVERAGE' ||
        t.categoryCode === 'SHOPPING'
    )) {
      const prev = merchantAgg.get(tx.subtitle) ?? {
        name: tx.subtitle,
        visitCount: 0,
        totalAmount: 0,
        favoriteCategory: tx.categoryName,
      };
      prev.visitCount += 1;
      prev.totalAmount += tx.amount;
      merchantAgg.set(tx.subtitle, prev);
    }
    const topMerchant =
      Array.from(merchantAgg.values()).sort(
        (a, b) => b.visitCount - a.visitCount || b.totalAmount - a.totalAmount
      )[0] ?? {
        name: 'KOPI KENANGAN KEMANG',
        visitCount: 1,
        totalAmount: 65000,
        favoriteCategory: 'Makanan & minuman',
      };

    const buckets = [
      {
        key: 'PAGI',
        label: 'Pagi (06:00–11:59 WIB)',
        headline: 'Tim Produktif Sejak Pagi!',
        insightCopy:
          'Mayoritas transaksimu berlangsung di pagi hari saat mulai beraktivitas.',
        count: 0,
      },
      {
        key: 'SIANG',
        label: 'Siang (12:00–14:59 WIB)',
        headline: 'Siangmu Penuh Gerak!',
        insightCopy:
          'Jam makan siang jadi waktu andalanmu buat bereskan transaksi dan ngopi.',
        count: 0,
      },
      {
        key: 'SORE',
        label: 'Sore (15:00–17:59 WIB)',
        headline: 'Jam Sore Paling Aktif!',
        insightCopy:
          'Menjelang pulang kerja sering jadi momen favoritmu bertransaksi dan jajan.',
        count: 0,
      },
      {
        key: 'MALAM',
        label: 'Malam (18:00–23:59 WIB)',
        headline: 'Santai Tapi Tetap Terkendali!',
        insightCopy:
          'Aktivitas transaksimu banyak terjadi di malam hari untuk makan malam & transfer.',
        count: 0,
      },
    ];

    for (const tx of expenseTx) {
      const hour = Number(tx.date.slice(11, 13)) || 12;
      if (hour >= 6 && hour < 12) buckets[0].count += 1;
      else if (hour >= 12 && hour < 15) buckets[1].count += 1;
      else if (hour >= 15 && hour < 18) buckets[2].count += 1;
      else buckets[3].count += 1;
    }
    const peakBucket = [...buckets].sort((a, b) => b.count - a.count)[0];
    const peakSharePct =
      expenseTx.length > 0
        ? Math.round((peakBucket.count / expenseTx.length) * 100)
        : 50;

    const partnerAgg = new Map<
      string,
      { name: string; bankName: string; interactionCount: number; totalAmount: number }
    >();
    for (const tx of expenseTx.filter((t) => t.methodLabel === 'Transfer')) {
      const parts = tx.subtitle.split(' · ');
      const bankName = parts[0] ?? 'BNI';
      const name = parts[1] ?? tx.subtitle;
      const prev = partnerAgg.get(name) ?? {
        name,
        bankName,
        interactionCount: 0,
        totalAmount: 0,
      };
      prev.interactionCount += 1;
      prev.totalAmount += tx.amount;
      partnerAgg.set(name, prev);
    }
    const topPartner =
      Array.from(partnerAgg.values()).sort(
        (a, b) => b.interactionCount - a.interactionCount || b.totalAmount - a.totalAmount
      )[0] ?? {
        name: 'SITI RAHMAWATI',
        bankName: 'BNI',
        interactionCount: 1,
        totalAmount: 2000000,
      };

    const totalVoucherSaved = this.db.vouchers
      .filter((v) => v.status === 'USED')
      .reduce((sum, v) => sum + v.discountAmount, 0);

    return {
      period,
      periodLabel: 'November 2026',
      activeDaysCount,
      totalTransactionsCount: periodTx.length,
      topCategory: {
        code: topCat.code,
        name: topCat.name,
        sharePct:
          totalExpense > 0
            ? Number(((topCat.totalAmount / totalExpense) * 100).toFixed(1))
            : 0,
        totalAmount: topCat.totalAmount,
        transactionCount: topCat.transactionCount,
      },
      topMerchant,
      peakHourPattern: {
        windowLabel: peakBucket.label,
        sharePct: peakSharePct,
        headline: peakBucket.headline,
        insightCopy: peakBucket.insightCopy,
      },
      topPartner,
      rpgSummary: {
        level: this.db.rpgProfile.level,
        xp: this.db.rpgProfile.xp,
        financialClassTitle: this.db.rpgProfile.financialClass.title,
        financialClassDescription: this.db.rpgProfile.financialClass.description,
        unlockedBadgesCount: this.db.badges.filter((b) => b.unlocked).length,
        totalBadgesCount: this.db.badges.length,
        pinnedBadgesCount: this.db.rpgProfile.pinnedBadgeIds.length,
        totalVoucherSaved,
      },
      personalityTagline: `${this.db.rpgProfile.financialClass.title} · Kebiasaan sehatmu makin konsisten bulan ini!`,
    };
  }

  async scanReceiptForSplitBill(sampleId?: string): Promise<ReceiptScanResponse> {
    await this.ensureHydrated();
    await delay(320);
    const matched = sampleId
      ? this.db.receiptSamples.find((r) => r.scanId === sampleId)
      : undefined;
    return clone(matched ?? this.db.receiptSamples[0]);
  }

  async getAssistantPrivacySettings(): Promise<AssistantPrivacySettings> {
    await this.ensureHydrated();
    await delay(140);
    return clone(this.db.privacySettings);
  }

  async updateAssistantPrivacySettings(
    payload: AssistantPrivacyUpdateRequest
  ): Promise<AssistantPrivacySettings> {
    await this.ensureHydrated();
    await delay(180);

    const changes: string[] = [];
    if (
      typeof payload.allowAnomalyAnalysis === 'boolean' &&
      payload.allowAnomalyAnalysis !== this.db.privacySettings.allowAnomalyAnalysis
    ) {
      this.db.privacySettings.allowAnomalyAnalysis = payload.allowAnomalyAnalysis;
      changes.push(
        `Analisis Anomali ${payload.allowAnomalyAnalysis ? 'diaktifkan' : 'dinonaktifkan'}`
      );
    }
    if (
      typeof payload.allowWrappedAnalytics === 'boolean' &&
      payload.allowWrappedAnalytics !== this.db.privacySettings.allowWrappedAnalytics
    ) {
      this.db.privacySettings.allowWrappedAnalytics = payload.allowWrappedAnalytics;
      changes.push(
        `wondr Wrapped ${payload.allowWrappedAnalytics ? 'diaktifkan' : 'dinonaktifkan'}`
      );
    }
    if (
      typeof payload.allowQuestPersonalization === 'boolean' &&
      payload.allowQuestPersonalization !==
        this.db.privacySettings.allowQuestPersonalization
    ) {
      this.db.privacySettings.allowQuestPersonalization =
        payload.allowQuestPersonalization;
      changes.push(
        `Personalisasi Quest ${payload.allowQuestPersonalization ? 'diaktifkan' : 'dinonaktifkan'}`
      );
    }

    if (changes.length > 0) {
      const ts = formatWIBTimestamp(new Date().toISOString());
      this.db.privacySettings.lastConsentUpdatedAt = ts;
      this.db.privacySettings.auditTrail.unshift({
        id: `aud_${Date.now()}`,
        timestampLabel: ts,
        actionLabel: changes.join(' · '),
      });
      this.db.privacySettings.auditTrail =
        this.db.privacySettings.auditTrail.slice(0, 12);
    }

    this.persist();
    return clone(this.db.privacySettings);
  }

  async clearAssistantMemory(): Promise<AssistantPrivacySettings> {
    await this.ensureHydrated();
    await delay(220);

    const ts = formatWIBTimestamp(new Date().toISOString());
    this.db.insightHighlight.userFeedback = null;
    this.db.privacySettings.lastConsentUpdatedAt = ts;
    this.db.privacySettings.auditTrail.unshift({
      id: `aud_${Date.now()}`,
      timestampLabel: ts,
      actionLabel: 'Memori konteks chat & preferensi asisten dibersihkan',
    });
    this.db.privacySettings.auditTrail =
      this.db.privacySettings.auditTrail.slice(0, 12);
    this.persist();
    return clone(this.db.privacySettings);
  }

  async executeQrisPayment(
    payload: QrisPaymentExecuteRequest,
    idempotencyKey: string
  ): Promise<TransferReceiptData> {
    await this.ensureHydrated();
    await delay(420);

    const cached = this.db.idempotencyCache.get(idempotencyKey);
    if (cached) {
      return clone(cached);
    }

    this.verifyPinOrThrow(payload.pin);

    const source = this.db.accounts.find((a) => a.id === payload.sourceAccountId);
    if (!source) {
      throw new ApiClientError('Rekening sumber tidak ditemukan.', 403, 'FORBIDDEN');
    }

    if (!Number.isInteger(payload.amount) || payload.amount <= 0) {
      throw new ApiClientError('Nominal QRIS tidak valid.', 400, 'VALIDATION_ERROR');
    }

    let discount = 0;
    const voucher = payload.voucherId
      ? this.db.vouchers.find(
          (v) => v.id === payload.voucherId && v.status === 'AVAILABLE'
        )
      : undefined;
    if (voucher) {
      discount = Math.min(payload.amount, voucher.discountAmount);
    }

    const netAmount = Math.max(0, payload.amount - discount);
    if (source.effectiveBalance < netAmount) {
      throw new ApiClientError(
        'Saldo efektif kamu tidak mencukupi untuk pembayaran QRIS ini.',
        422,
        'INSUFFICIENT_BALANCE'
      );
    }

    source.effectiveBalance -= netAmount;
    if (voucher) {
      voucher.status = 'USED';
      this.grantXp(25);
      this.advanceBadgeProgress('bdg_voucher', 1);
    }
    this.syncQuestSpend(payload.categoryCode, netAmount);

    const nowIso = new Date().toISOString();
    this.db.transactions.unshift({
      id: `tx_${Date.now()}`,
      accountId: source.id,
      period: '2026-11',
      date: nowIso,
      dateLabel: formatShortDateLabel(nowIso),
      type: 'EXPENSE',
      categoryCode: payload.categoryCode,
      categoryName: payload.categoryName,
      title: 'QRIS',
      subtitle: payload.merchantName,
      methodLabel: 'QRIS',
      status: 'SUCCESS',
      amount: netAmount,
    });

    const refId = `${Date.now()}${Math.floor(1000000 + Math.random() * 8999999)}`;
    const receipt: TransferReceiptData = {
      refId,
      status: 'SUCCESS',
      timestamp: nowIso,
      formattedTimestamp: formatWIBTimestamp(nowIso),
      amount: payload.amount,
      adminFee: 0,
      totalAmount: netAmount,
      recipient: {
        accountHolderName: payload.merchantName,
        bankName: discount > 0 ? `QRIS · Diskon Rp${discount.toLocaleString('id-ID')}` : 'QRIS',
        accountNumber: payload.categoryName,
        isSaved: true,
      },
      sourceAccount: {
        productName: source.productName,
        maskedAccountNumber: maskAccountNumber(source.accountNumber),
        remainingBalance: source.effectiveBalance,
      },
    };

    this.db.idempotencyCache.set(idempotencyKey, receipt);
    this.persist();
    return clone(receipt);
  }
}

export const mockApiService = new MockApiService();
