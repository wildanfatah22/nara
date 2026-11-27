export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'TOKEN_EXPIRED'
  | 'INVALID_PIN'
  | 'FORBIDDEN'
  | 'RECIPIENT_NOT_FOUND'
  | 'DUPLICATE_TRANSACTION'
  | 'INSUFFICIENT_BALANCE'
  | 'PIN_LOCKED'
  | 'RATE_LIMITED'
  | 'FEATURE_MAINTENANCE'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export interface ApiErrorDetail {
  code: ApiErrorCode;
  details?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error?: ApiErrorDetail;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    code: ApiErrorCode,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// --- Auth ---

export interface UserProfile {
  id: string;
  fullName: string;
  displayName: string;
  initials: string;
  poin: number;
}

export interface AuthSessionData {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserProfile;
}

export interface LoginRequest {
  identifier: string;
  pin: string;
  deviceId: string;
}

export interface BiometricLoginRequest {
  deviceId: string;
  biometricToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenData {
  accessToken: string;
  refreshToken: string;
}

// --- Dashboard: Promos, Accounts, E-Wallets ---

export type PromoPlacement = 'prelogin' | 'dashboard';

export interface PromoItem {
  id: string;
  periodLabel: string;
  title: string;
  subtitle: string;
  tag: string;
  imageUrl: string | null;
  bgColor: string;
}

export interface AccountItem {
  id: string;
  productName: string;
  accountNumber: string;
  maskedAccountNumber: string;
  isPrimary: boolean;
  currency: 'IDR';
  effectiveBalance: number;
  cardTheme: 'orange' | 'teal' | 'dark';
}

export interface EwalletSummaryItem {
  providerCode: 'GOPAY' | 'LINKAJA' | string;
  providerName: string;
  isLinked: boolean;
  balance: number | null;
}

// --- Insight ---

export type InsightFeedbackType = 'LIKE' | 'DISLIKE';

export interface InsightHighlightData {
  id: string;
  publishedDate: string;
  title: string;
  shortDescription: string;
  fullContent: string;
  imageUrl: string | null;
  ctaLabel: string;
  ctaTarget: string;
  userFeedback: InsightFeedbackType | null;
}

export interface InsightFeedbackRequest {
  feedback: InsightFeedbackType;
}

export interface InsightFeedbackData {
  id: string;
  userFeedback: InsightFeedbackType;
}

export type RecapType = 'EXPENSE' | 'INCOME';

export interface FinancialRecapCategory {
  code: string;
  name: string;
  amount: number;
  percentage: number;
  transactionCount: number;
  color: string;
  iconKey: string;
}

export interface FinancialRecapData {
  period: string;
  periodLabel: string;
  accountFilterLabel: string;
  totalIncome: number;
  totalExpense: number;
  netDifference: number;
  activeType: RecapType;
  categories: FinancialRecapCategory[];
}

export interface FinancialRecapParams {
  period: string;
  accountIds: string[];
  type: RecapType;
}

export interface CategoryTransactionItem {
  id: string;
  accountId: string;
  period: string;
  date: string;
  dateLabel: string;
  type: RecapType;
  categoryCode: string;
  categoryName: string;
  title: string;
  subtitle: string;
  methodLabel: string;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  amount: number;
}

export interface CategoryTransactionsParams {
  period: string;
  accountIds: string[];
  categoryCode: string;
  type: RecapType;
}

export interface CategoryTransactionsData {
  categoryCode: string;
  categoryName: string;
  iconKey: string;
  color: string;
  periodLabel: string;
  totalAmount: number;
  transactionCount: number;
  items: CategoryTransactionItem[];
}

export interface RecapSettingsData {
  startDayOfMonth: number;
  weeklyHighlightEnabled: boolean;
  monthlyHighlightEnabled: boolean;
}

// --- Transaction History (Bukti Transaksi) ---

export interface FundingSourceItem {
  id: string;
  group: 'SAVINGS' | 'CREDIT_CARD';
  productName: string;
  displayNumber: string;
}

export type TransactionPeriodPreset =
  | 'TODAY'
  | 'LAST_7_DAYS'
  | 'LAST_30_DAYS'
  | 'LAST_3_MONTHS'
  | 'CUSTOM';

export type TransactionStatusType = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface TransactionHistoryFilter {
  monthKey: string | null;
  sourceIds: string[];
  periodPreset: TransactionPeriodPreset | null;
  customStartDate: string | null;
  customEndDate: string | null;
  methods: string[];
  statuses: TransactionStatusType[];
}

export interface TransactionHistoryItem {
  id: string;
  accountId: string;
  date: string;
  dateGroupLabel: string;
  title: string;
  subtitle: string;
  methodLabel: string;
  status: TransactionStatusType;
  statusLabel: string;
  type: RecapType;
  amount: number;
}

export interface TransactionHistoryData {
  items: TransactionHistoryItem[];
  availableSources: FundingSourceItem[];
}

// --- Growth ---

export interface GrowthPortfolio {
  categoryName: string;
  totalValue: number;
  growthAmount: number;
  growthPercentage: number;
}

export interface GrowthProductItem {
  code: string;
  eyebrow: string;
  name: string;
  partnerName?: string;
  badge: string | null;
  description: string;
  isAvailable: boolean;
  unavailableTitle: string | null;
  unavailableMessage: string | null;
}

export interface GrowthOverviewData {
  portfolio: GrowthPortfolio;
  products: GrowthProductItem[];
}

// --- Transfer ---

export type RecipientTab = 'saved' | 'recent';

export interface RecipientItem {
  id: string;
  aliasName: string;
  accountHolderName: string;
  initials: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  isSaved: boolean;
  isFavorite: boolean;
  lastTransferredAt: string | null;
}

export interface RecipientsListData {
  savedLimit: number;
  savedCount: number;
  items: RecipientItem[];
}

export interface GetRecipientsParams {
  tab: RecipientTab;
  q?: string;
}

export interface SaveRecipientRequest {
  aliasName: string;
  bankCode: string;
  accountNumber: string;
}

export interface SaveRecipientData {
  id: string;
  aliasName: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  isSaved: boolean;
}

export interface BankItem {
  bankCode: string;
  bankName: string;
  shortName: string;
  supportsBiFast: boolean;
}

export type TransferMethodCode = 'BI_FAST' | 'REALTIME_ONLINE';

export type TransferInquiryRequest =
  | {
      type: 'ACCOUNT';
      bankCode: string;
      accountNumber: string;
      transferMethod: TransferMethodCode;
    }
  | {
      type: 'PROXY';
      proxyValue: string;
      transferMethod: TransferMethodCode;
    };

export interface TransferMethodOption {
  code: TransferMethodCode;
  label: string;
  adminFee: number;
}

export interface TransferPurposeOption {
  code: string;
  label: string;
}

export interface TransferInquiryData {
  inquiryToken: string;
  expiresAt: string;
  recipient: {
    accountHolderName: string;
    bankCode: string;
    bankName: string;
    accountNumber: string;
    initials: string;
  };
  availableMethods: TransferMethodOption[];
  purposes: TransferPurposeOption[];
}

export interface TransferExecuteRequest {
  inquiryToken: string;
  sourceAccountId: string;
  amount: number;
  transferMethod: TransferMethodCode;
  purposeCode: string;
  note: string;
  pin: string;
}

export interface TransferReceiptData {
  refId: string;
  status: 'SUCCESS';
  timestamp: string;
  formattedTimestamp: string;
  amount: number;
  adminFee: number;
  totalAmount: number;
  recipient: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    isSaved: boolean;
  };
  sourceAccount: {
    productName: string;
    maskedAccountNumber: string;
    remainingBalance: number;
  };
}

/**
 * Shared contract implemented by both real HTTP client and stateful mock adapter.
 */
export interface WondrApiService {
  login(payload: LoginRequest): Promise<AuthSessionData>;
  biometricLogin(payload: BiometricLoginRequest): Promise<AuthSessionData>;
  refreshToken(payload: RefreshTokenRequest): Promise<RefreshTokenData>;
  logout(): Promise<void>;

  getPromos(placement: PromoPlacement): Promise<PromoItem[]>;
  getAccounts(): Promise<AccountItem[]>;
  getEwalletSummaries(): Promise<EwalletSummaryItem[]>;

  getInsightHighlight(): Promise<InsightHighlightData>;
  submitInsightFeedback(id: string, payload: InsightFeedbackRequest): Promise<InsightFeedbackData>;
  getFinancialRecap(params: FinancialRecapParams): Promise<FinancialRecapData>;
  getRecapCategoryTransactions(
    params: CategoryTransactionsParams
  ): Promise<CategoryTransactionsData>;
  getRecapSettings(): Promise<RecapSettingsData>;
  updateRecapSettings(payload: RecapSettingsData): Promise<RecapSettingsData>;

  getTransactionHistory(filter: TransactionHistoryFilter): Promise<TransactionHistoryData>;

  getGrowthOverview(): Promise<GrowthOverviewData>;

  getRecipients(params: GetRecipientsParams): Promise<RecipientsListData>;
  saveRecipient(payload: SaveRecipientRequest): Promise<SaveRecipientData>;
  getBanks(): Promise<BankItem[]>;
  inquiryTransfer(payload: TransferInquiryRequest): Promise<TransferInquiryData>;
  executeTransfer(
    payload: TransferExecuteRequest,
    idempotencyKey: string
  ): Promise<TransferReceiptData>;
}
