import {
  ApiClientError,
  type AuthSessionData,
  type BankItem,
  type BiometricLoginRequest,
  type EwalletSummaryItem,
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
  type RecipientsListData,
  type RefreshTokenData,
  type RefreshTokenRequest,
  type SaveRecipientData,
  type SaveRecipientRequest,
  type TransferExecuteRequest,
  type TransferInquiryData,
  type TransferInquiryRequest,
  type TransferReceiptData,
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
  MAX_SAVED_RECIPIENTS,
  type MockDbState,
} from './mockDb';

const SIMULATED_LATENCY_MS = 350;
const MAX_PIN_ATTEMPTS = 3;
const PIN_LOCK_DURATION_MS = 15 * 60 * 1000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class MockApiService implements WondrApiService {
  private db: MockDbState = createInitialMockDb();

  reset(): void {
    this.db = createInitialMockDb();
  }

  async login(payload: LoginRequest): Promise<AuthSessionData> {
    await delay(SIMULATED_LATENCY_MS);
    if (payload.pin !== DEMO_PIN) {
      throw new ApiClientError('PIN login tidak valid. Gunakan 123456 untuk mode demo.', 401, 'INVALID_PIN');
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
    const categories =
      params.type === 'EXPENSE' ? this.db.expenseCategories : this.db.incomeCategories;

    return {
      periodLabel: '1 Nov 2026 - 26 Nov 2026',
      accountFilterLabel:
        params.accountId === 'ALL' ? 'Semua tabungan & giro rupiah' : 'TAPLUS PEGAWAI BNI',
      totalIncome: this.db.totalIncome,
      totalExpense: this.db.totalExpense,
      netDifference: this.db.totalIncome - this.db.totalExpense,
      activeType: params.type,
      categories: clone(categories),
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

  async executeTransfer(
    payload: TransferExecuteRequest,
    idempotencyKey: string
  ): Promise<TransferReceiptData> {
    await delay(450);

    // 1. Check idempotency cache first
    const cached = this.db.idempotencyCache.get(idempotencyKey);
    if (cached) {
      return clone(cached);
    }

    // 2. Check PIN lock
    if (this.db.pinLockedUntil && Date.now() < this.db.pinLockedUntil) {
      throw new ApiClientError(
        'PIN kamu diblokir sementara karena 3 kali salah input. Coba lagi nanti.',
        423,
        'PIN_LOCKED',
        { lockedUntil: new Date(this.db.pinLockedUntil).toISOString() }
      );
    }

    // 3. Verify PIN
    if (payload.pin !== DEMO_PIN) {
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

    // 4. Verify inquiry token
    const inquiry = this.db.inquiries.get(payload.inquiryToken);
    if (!inquiry || inquiry.used || Date.now() > inquiry.expiresAt) {
      throw new ApiClientError(
        'Sesi detail transfer sudah kedaluwarsa. Silakan ulangi proses transfer.',
        400,
        'VALIDATION_ERROR'
      );
    }

    // 5. Verify source account & balance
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

    // 6. Commit atomic mock state changes
    inquiry.used = true;
    source.effectiveBalance -= totalAmount;

    // Update Insight expense recap
    this.db.totalExpense += totalAmount;
    const outgoingCat = this.db.expenseCategories.find((c) => c.code === 'OUTGOING_TRANSFER');
    if (outgoingCat) {
      outgoingCat.amount += totalAmount;
      for (const cat of this.db.expenseCategories) {
        cat.percentage = Number(((cat.amount / this.db.totalExpense) * 100).toFixed(1));
      }
    }

    // Update or add recipient to recent list
    const nowIso = new Date().toISOString();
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
}

export const mockApiService = new MockApiService();
