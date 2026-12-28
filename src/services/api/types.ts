/**
 * Semantic error codes used across the app. The backend sends `NARA-xxxx` codes; they are
 * translated in `services/api/errorCodes.ts`, and the mock throws these codes directly.
 */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'TOKEN_EXPIRED'
  | 'INVALID_PIN'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'DUPLICATE_TRANSACTION'
  | 'INSUFFICIENT_BALANCE'
  | 'PIN_LOCKED'
  | 'RATE_LIMITED'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_INACTIVE'
  | 'INVALID_BIOMETRIC_TOKEN'
  | 'BIOMETRIC_DEVICE_NOT_ENROLLED'
  | 'INVALID_REFRESH_TOKEN'
  | 'SESSION_INVALID'
  | 'REFRESH_TOKEN_EXPIRED'
  | 'AUDIO_TOO_LARGE'
  | 'DUPLICATE_RESOURCE'
  | 'FEATURE_MAINTENANCE'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'UNKNOWN_ERROR';

export interface ApiValidationError {
  field: string;
  message: string;
  rejectedValue?: unknown;
}

/** `error` object of the nara-services envelope. */
export interface ApiErrorBody {
  /** Backend code, e.g. "NARA-4003". */
  errorCode: string;
  message: string;
  path?: string;
  traceId?: string;
  details?: Record<string, unknown>;
  validationErrors?: ApiValidationError[];
}

/** nara-services response envelope. `data` is absent on void endpoints and on errors. */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiErrorBody;
  timestamp?: string;
  traceId?: string;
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
  role?: 'CUSTOMER' | 'ADMIN';
}

export interface AuthSessionData {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserProfile;
}

export interface LoginRequest {
  /** nara-services logs in by email (seed: nara.demo@example.com). */
  email: string;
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
  /** E-wallet account id; also the top-up option id. Null for a provider the user never linked. */
  id: string | null;
  providerCode: 'GOPAY' | 'LINKAJA' | string;
  providerName: string;
  isLinked: boolean;
  balance: number | null;
  /** Phone registered for this wallet, masked by the backend (`0812****1111`). */
  maskedPhoneNumber?: string | null;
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

// --- Sahabat Wondr (AI Financial Assistant MVP) ---

export type AssistantIntentType =
  | 'TRANSFER_INTENT'
  | 'DISAMBIGUATION'
  | 'NOT_FOUND'
  | 'INSUFFICIENT_BALANCE'
  | 'TOPUP_BILL_INTENT'
  | 'TOPUP_BILL_MULTI'
  | 'MUTATION_QUERY'
  | 'SPLIT_BILL_INTENT'
  | 'RECURRING_INTENT'
  | 'SPENDING_ANOMALY'
  | 'QUEST_PROGRESS'
  | 'NAVIGATION'
  | 'CLARIFICATION'
  | 'GENERAL_HELP'
  | 'OUT_OF_SCOPE';

export interface AssistantRecipientCandidate {
  id: string;
  aliasName: string;
  accountHolderName: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  last4Digits: string;
  initials: string;
}

export interface AssistantTopupBillOption {
  id: string;
  category: 'EWALLET' | 'PLN' | 'PDAM';
  providerCode: string;
  providerName: string;
  customerId: string;
  customerLabel: string;
  billAmount: number | null;
  adminFee: number;
}

export interface AssistantTransferPayload {
  kind: 'TRANSFER_INTENT';
  inquiry: TransferInquiryData;
  sourceAccount: AccountItem;
  amount: number;
  adminFee: number;
  isExtremeAmount: boolean;
  extremeWarningText?: string;
}

export interface AssistantDisambiguationPayload {
  kind: 'DISAMBIGUATION';
  queryName: string;
  amount: number | null;
  candidates: AssistantRecipientCandidate[];
}

export interface AssistantNotFoundPayload {
  kind: 'NOT_FOUND';
  queryName: string;
  /** Set only when the target is a known e-wallet the user has not linked yet. */
  ewalletProviderCode?: string | null;
  ewalletProviderName?: string | null;
}

export interface AssistantInsufficientBalancePayload {
  kind: 'INSUFFICIENT_BALANCE';
  requiredAmount: number;
  availableBalance: number;
  currentSource: AccountItem;
  alternativeSources: AccountItem[];
  pendingTarget?: {
    type: 'TRANSFER';
    bankCode: string;
    accountNumber: string;
    amount: number;
  };
}

export interface AssistantTopupBillInquiryRequest {
  ewalletAccountId: string;
  sourceAccountId: string;
  amount: number;
}

export interface AssistantTopupBillPayload {
  kind: 'TOPUP_BILL_INTENT';
  option: AssistantTopupBillOption;
  amount: number;
  sourceAccount: AccountItem;
  inquiryToken: string;
}

export interface AssistantTopupBillMultiPayload {
  kind: 'TOPUP_BILL_MULTI';
  categoryLabel: string;
  requestedAmount: number | null;
  options: AssistantTopupBillOption[];
}

export interface AssistantMutationQueryPayload {
  kind: 'MUTATION_QUERY';
  period: string;
  periodLabel: string;
  categoryCode: string | null;
  categoryLabel: string;
  totalAmount: number;
  transactionCount: number;
  topTransactions: CategoryTransactionItem[];
}

export interface SplitBillParticipantShare {
  id: string;
  name: string;
  initials: string;
  isSelf: boolean;
  bankName?: string;
  accountNumber?: string;
  shareAmount: number;
}

export interface AssistantSplitBillPayload {
  kind: 'SPLIT_BILL_INTENT';
  merchantName: string;
  transactionDateLabel: string;
  totalAmount: number;
  participants: SplitBillParticipantShare[];
  splitMode: 'EQUAL' | 'CUSTOM';
}

export interface RecurringScheduleItem {
  id: string;
  recipientId: string;
  recipientName: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  amount: number;
  title: string;
  schedulePattern: string;
  scheduleLabel: string;
  nextDueDateLabel: string;
  status: 'PENDING_APPROVAL' | 'ACTIVE';
}

export interface AssistantRecurringPayload {
  kind: 'RECURRING_INTENT';
  draftSchedule: Omit<RecurringScheduleItem, 'id' | 'status'>;
  existingSchedules: RecurringScheduleItem[];
}

export interface SpendingAnomalyItem {
  categoryCode: string;
  categoryName: string;
  iconKey: string;
  color: string;
  currentAmount: number;
  baselineAverage: number;
  deltaAmount: number;
  increasePercentage: number;
  period: string;
}

/** EXPIRED is set by the backend on read (period over and nothing left to claim); it is never stored. */
export type QuestStatus = 'OFFERED' | 'ACTIVE' | 'COMPLETED' | 'CLAIMED' | 'EXPIRED';

export type QuestType = 'SPEND_CAP' | 'ACTION_COUNT';

export interface QuestItem {
  id: string;
  questType?: QuestType;
  categoryCode: string;
  title: string;
  description: string;
  targetLimit: number;
  currentSpend: number;
  targetCount?: number | null;
  currentCount?: number;
  remainingDays: number;
  rewardBadgeTitle: string;
  rewardVoucherTitle: string;
  rewardDiscountAmount: number;
  status: QuestStatus;
  /** Backend decides: SPEND_CAP only after its period ends under the cap, ACTION_COUNT once the target is met. */
  claimable: boolean;
}

export type BadgeTier = 'BRONZE' | 'SILVER' | 'GOLD';
export type BadgeCategory = 'HEMAT' | 'DISIPLIN' | 'SOSIAL' | 'GROWTH';

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  iconKey: string;
  tier: BadgeTier;
  category: BadgeCategory;
  progressCurrent: number;
  progressTarget: number;
  unlocked: boolean;
  unlockedAtLabel: string | null;
}

export interface AssistantFinancialClass {
  code: string;
  title: string;
  description: string;
}

export interface AssistantRpgProfile {
  level: number;
  xp: number;
  nextLevelXp: number;
  streakDays: number;
  pinnedBadgeIds: string[];
  financialClass: AssistantFinancialClass;
}

export interface VoucherItem {
  id: string;
  title: string;
  merchantScope: string;
  discountAmount: number;
  expiryLabel: string;
  status: 'AVAILABLE' | 'USED' | 'EXPIRED';
}

export interface RewardsWalletData {
  profile: AssistantRpgProfile;
  quests: QuestItem[];
  badges: BadgeItem[];
  vouchers: VoucherItem[];
}

export interface WondrWrappedData {
  period: string;
  periodLabel: string;
  activeDaysCount: number;
  totalTransactionsCount: number;
  topCategory: {
    code: string;
    name: string;
    sharePct: number;
    totalAmount: number;
    transactionCount: number;
  };
  topMerchant: {
    name: string;
    visitCount: number;
    totalAmount: number;
    favoriteCategory: string;
  };
  peakHourPattern: {
    windowLabel: string;
    sharePct: number;
    headline: string;
    insightCopy: string;
  };
  topPartner: {
    name: string;
    bankName: string;
    interactionCount: number;
    totalAmount: number;
  };
  rpgSummary: {
    level: number;
    xp: number;
    financialClassTitle: string;
    financialClassDescription: string;
    unlockedBadgesCount: number;
    totalBadgesCount: number;
    pinnedBadgesCount: number;
    totalVoucherSaved: number;
  };
  personalityTagline: string;
}

export interface ReceiptLineItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface ReceiptScanResponse {
  scanId: string;
  merchantName: string;
  dateLabel: string;
  taxAndServiceFee: number;
  subtotal: number;
  grandTotal: number;
  items: ReceiptLineItem[];
}

export interface PrivacyAuditEntry {
  id: string;
  timestampLabel: string;
  actionLabel: string;
}

export interface AssistantPrivacySettings {
  allowAnomalyAnalysis: boolean;
  allowWrappedAnalytics: boolean;
  allowQuestPersonalization: boolean;
  lastConsentUpdatedAt: string;
  consentVersion: string;
  auditTrail: PrivacyAuditEntry[];
}

export interface AssistantPrivacyUpdateRequest {
  allowAnomalyAnalysis?: boolean;
  allowWrappedAnalytics?: boolean;
  allowQuestPersonalization?: boolean;
}

export interface AssistantSpendingAnomalyPayload {
  kind: 'SPENDING_ANOMALY';
  periodLabel: string;
  baselineLabel: string;
  totalCurrentExpense: number;
  totalBaselineExpense: number;
  overallIncreasePct: number;
  anomalies: SpendingAnomalyItem[];
  suggestedQuests: QuestItem[];
}

export interface AssistantQuestProgressPayload {
  kind: 'QUEST_PROGRESS';
  quests: QuestItem[];
  unlockedBadgeCount: number;
  availableVoucherCount: number;
}

export interface AssistantNavigationShortcut {
  id: string;
  label: string;
}

/** Buttons that open an existing app screen ("kartu kreditku di mana?"). */
export interface AssistantNavigationPayload {
  kind: 'NAVIGATION';
  shortcuts: AssistantNavigationShortcut[];
}

export type AssistantPayload =
  | AssistantTransferPayload
  | AssistantDisambiguationPayload
  | AssistantNotFoundPayload
  | AssistantInsufficientBalancePayload
  | AssistantTopupBillPayload
  | AssistantTopupBillMultiPayload
  | AssistantMutationQueryPayload
  | AssistantSplitBillPayload
  | AssistantRecurringPayload
  | AssistantSpendingAnomalyPayload
  | AssistantQuestProgressPayload
  | AssistantNavigationPayload
  | null;

export interface SplitBillCreateRequest {
  intentId: string;
  merchantName: string;
  totalAmount: number;
  participants: SplitBillParticipantShare[];
}

export interface SplitBillRecord {
  id: string;
  shareLink: string;
  merchantName: string;
  totalAmount: number;
  participants: SplitBillParticipantShare[];
  createdAt: string;
}

export interface RecurringScheduleCreateRequest {
  intentId: string;
  recipientId: string;
  recipientName: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  amount: number;
  title: string;
  schedulePattern: string;
  scheduleLabel: string;
  nextDueDateLabel: string;
}

export type AssistantTier0Action =
  | 'TRANSFER'
  | 'TOPUP_BILL'
  | 'MUTATION_QUERY'
  | 'SPENDING_ANOMALY'
  | 'QUEST_PROGRESS'
  | 'SPLIT_BILL'
  | 'RECURRING';

export interface AssistantClientIntentHint {
  tier0Action: AssistantTier0Action;
  extractedAmount?: number | null;
  recipientHint?: string | null;
  confidence: 'HIGH' | 'MEDIUM';
  source: 'QUICK_PROMPT' | 'LOCAL_PARSER';
}

export interface AssistantChatRequest {
  sessionId: string;
  message: string;
  preferredSourceAccountId?: string;
  selectedOptionId?: string;
  /** Tier-0 hint for Layer 2 Gateway fast-path routing. Advisory only; the backend decides. */
  intentHint?: AssistantClientIntentHint;
}

export interface AssistantChatResponse {
  intentId: string;
  intentType: AssistantIntentType;
  replyText: string;
  payload: AssistantPayload;
}

export interface AssistantTopupBillExecuteRequest {
  intentId: string;
  inquiryToken: string;
  optionId: string;
  sourceAccountId: string;
  amount: number;
  pin: string;
}

export interface AssistantVoiceRequest {
  sessionId: string;
  audioUri: string;
  durationSec?: number;
  preferredSourceAccountId?: string;
  simulatedTranscript?: string;
}

export interface AssistantVoiceTranscribeResponse {
  transcript: string;
  durationSec?: number;
}

export interface AssistantVoiceResponse {
  transcript: string;
  assistant: AssistantChatResponse;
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

export type TransferMethodCode = 'INTERNAL' | 'BI_FAST' | 'REALTIME_ONLINE';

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

export interface QrisPaymentExecuteRequest {
  merchantName: string;
  categoryCode: string;
  categoryName: string;
  sourceAccountId: string;
  amount: number;
  voucherId?: string | null;
  pin: string;
}

/** Implemented by both the HTTP client and the stateful mock adapter. */
export interface WondrApiService {
  login(payload: LoginRequest): Promise<AuthSessionData>;
  biometricLogin(payload: BiometricLoginRequest): Promise<AuthSessionData>;
  enrollBiometric(payload: BiometricLoginRequest): Promise<void>;
  refreshToken(payload: RefreshTokenRequest): Promise<RefreshTokenData>;
  logout(): Promise<void>;

  getPromos(placement: PromoPlacement): Promise<PromoItem[]>;
  getAccounts(): Promise<AccountItem[]>;
  getEwalletSummaries(): Promise<EwalletSummaryItem[]>;
  /** `phoneNumber` only when the user has no e-wallet number on file yet. */
  linkEwallet(providerCode: string, phoneNumber?: string): Promise<EwalletSummaryItem>;
  unlinkEwallet(providerCode: string): Promise<EwalletSummaryItem>;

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

  sendAssistantMessage(
    payload: AssistantChatRequest,
    signal?: AbortSignal
  ): Promise<AssistantChatResponse>;
  transcribeAssistantVoice(
    payload: AssistantVoiceRequest,
    signal?: AbortSignal
  ): Promise<AssistantVoiceTranscribeResponse>;
  sendAssistantVoice(
    payload: AssistantVoiceRequest,
    signal?: AbortSignal
  ): Promise<AssistantVoiceResponse>;
  /** Top-up form draft (no chat); same rules and token as the chat draft. */
  inquireTopupBill(payload: AssistantTopupBillInquiryRequest): Promise<AssistantChatResponse>;
  executeAssistantTopupBill(
    payload: AssistantTopupBillExecuteRequest,
    idempotencyKey: string
  ): Promise<TransferReceiptData>;
  createSplitBill(payload: SplitBillCreateRequest): Promise<SplitBillRecord>;
  getRecurringSchedules(): Promise<RecurringScheduleItem[]>;
  createRecurringSchedule(
    payload: RecurringScheduleCreateRequest
  ): Promise<RecurringScheduleItem>;
  deleteRecurringSchedule(id: string): Promise<void>;
  prepareRecurringExecution(scheduleId: string): Promise<AssistantTransferPayload>;

  getRewardsWallet(): Promise<RewardsWalletData>;
  acceptQuest(questId: string): Promise<QuestItem>;
  claimQuestReward(questId: string): Promise<RewardsWalletData>;
  redeemVoucher(voucherId: string): Promise<VoucherItem>;
  updatePinnedBadges(pinnedBadgeIds: string[]): Promise<RewardsWalletData>;
  getWondrWrapped(period?: string): Promise<WondrWrappedData>;
  scanReceiptForSplitBill(sampleId?: string): Promise<ReceiptScanResponse>;
  getAssistantPrivacySettings(): Promise<AssistantPrivacySettings>;
  updateAssistantPrivacySettings(
    payload: AssistantPrivacyUpdateRequest
  ): Promise<AssistantPrivacySettings>;
  clearAssistantMemory(): Promise<AssistantPrivacySettings>;
  executeQrisPayment(
    payload: QrisPaymentExecuteRequest,
    idempotencyKey: string
  ): Promise<TransferReceiptData>;
}
