import { httpClient } from './client';
import { ApiClientError } from './types';
import type {
  AccountItem,
  ApiResponse,
  AssistantChatRequest,
  AssistantChatResponse,
  AssistantPrivacySettings,
  AssistantPrivacyUpdateRequest,
  AssistantTopupBillExecuteRequest,
  AssistantTopupBillInquiryRequest,
  AssistantVoiceRequest,
  AssistantVoiceResponse,
  AssistantVoiceTranscribeResponse,
  AuthSessionData,
  BankItem,
  BiometricLoginRequest,
  CategoryTransactionsData,
  CategoryTransactionsParams,
  EwalletSummaryItem,
  FinancialRecapData,
  FinancialRecapParams,
  GetRecipientsParams,
  GrowthOverviewData,
  InsightFeedbackData,
  InsightFeedbackRequest,
  InsightHighlightData,
  LoginRequest,
  PromoItem,
  PromoPlacement,
  QrisPaymentExecuteRequest,
  QuestItem,
  RecapSettingsData,
  ReceiptScanResponse,
  RecipientsListData,
  RecurringScheduleCreateRequest,
  RecurringScheduleItem,
  RefreshTokenData,
  RefreshTokenRequest,
  RewardsWalletData,
  SaveRecipientData,
  SaveRecipientRequest,
  SplitBillCreateRequest,
  SplitBillRecord,
  TransactionHistoryData,
  TransactionHistoryFilter,
  TransferExecuteRequest,
  TransferInquiryData,
  TransferInquiryRequest,
  TransferReceiptData,
  VoucherItem,
  WondrApiService,
  WondrWrappedData,
} from './types';

/**
 * The assistant can call an AI provider (each call capped at 8 s by NARA_AI_TIMEOUT_MS on the
 * backend), so it gets more time than the default 15 s. Voice adds upload + speech-to-text.
 */
const ASSISTANT_CHAT_TIMEOUT_MS = 20_000;
const ASSISTANT_VOICE_TIMEOUT_MS = 35_000;

/** Returns `data` from the nara-services envelope (errors are thrown by the client interceptor). */
async function unwrap<T>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const { data: body } = await promise;
  if (body.data === undefined) {
    throw new ApiClientError(
      'Respons server tidak lengkap. Coba lagi nanti.',
      200,
      'UNKNOWN_ERROR'
    );
  }
  return body.data;
}

/** React Native's multipart file part (RN's FormData accepts this shape, DOM typings don't). */
interface RNFormDataFile {
  uri: string;
  name: string;
  type: string;
}

function appendRNFile(formData: FormData, field: string, file: RNFormDataFile): void {
  formData.append(field, file as unknown as Blob);
}

function buildVoiceFormData(payload: AssistantVoiceRequest, includeSourceAccount: boolean): FormData {
  const formData = new FormData();
  formData.append('sessionId', payload.sessionId);
  appendRNFile(formData, 'audio', {
    uri: payload.audioUri,
    name: 'voice-command.m4a',
    type: 'audio/m4a',
  });
  if (typeof payload.durationSec === 'number') {
    formData.append('durationSec', String(payload.durationSec));
  }
  if (includeSourceAccount && payload.preferredSourceAccountId) {
    formData.append('preferredSourceAccountId', payload.preferredSourceAccountId);
  }
  return formData;
}

export const realApiService: WondrApiService = {
  login: (payload: LoginRequest) =>
    unwrap(httpClient.post<ApiResponse<AuthSessionData>>('/auth/login', payload)),

  biometricLogin: (payload: BiometricLoginRequest) =>
    unwrap(httpClient.post<ApiResponse<AuthSessionData>>('/auth/biometric', payload)),

  enrollBiometric: async (payload: BiometricLoginRequest) => {
    await httpClient.post<ApiResponse<null>>('/auth/biometric/enroll', payload);
  },

  refreshToken: (payload: RefreshTokenRequest) =>
    unwrap(httpClient.post<ApiResponse<RefreshTokenData>>('/auth/refresh', payload)),

  logout: async () => {
    await httpClient.post<ApiResponse<null>>('/auth/logout');
  },

  getPromos: (placement: PromoPlacement) =>
    unwrap(
      httpClient.get<ApiResponse<PromoItem[]>>('/promos', {
        params: { placement },
      })
    ),

  getAccounts: () => unwrap(httpClient.get<ApiResponse<AccountItem[]>>('/accounts')),

  getEwalletSummaries: () =>
    unwrap(httpClient.get<ApiResponse<EwalletSummaryItem[]>>('/ewallets/summary')),

  linkEwallet: (providerCode: string, phoneNumber?: string) =>
    unwrap(
      httpClient.post<ApiResponse<EwalletSummaryItem>>(
        `/ewallets/${encodeURIComponent(providerCode)}/link`,
        phoneNumber ? { phoneNumber } : undefined
      )
    ),

  unlinkEwallet: (providerCode: string) =>
    unwrap(
      httpClient.post<ApiResponse<EwalletSummaryItem>>(
        `/ewallets/${encodeURIComponent(providerCode)}/unlink`
      )
    ),

  getInsightHighlight: () =>
    unwrap(httpClient.get<ApiResponse<InsightHighlightData>>('/insights/highlight')),

  submitInsightFeedback: (id: string, payload: InsightFeedbackRequest) =>
    unwrap(
      httpClient.post<ApiResponse<InsightFeedbackData>>(
        `/insights/highlight/${encodeURIComponent(id)}/feedback`,
        payload
      )
    ),

  getFinancialRecap: (params: FinancialRecapParams) =>
    unwrap(
      httpClient.get<ApiResponse<FinancialRecapData>>('/insights/recap', {
        params: {
          period: params.period,
          accountIds: params.accountIds.length > 0 ? params.accountIds.join(',') : 'ALL',
          type: params.type,
        },
      })
    ),

  getRecapCategoryTransactions: (params: CategoryTransactionsParams) =>
    unwrap(
      httpClient.get<ApiResponse<CategoryTransactionsData>>(
        `/insights/recap/categories/${encodeURIComponent(params.categoryCode)}`,
        {
          params: {
            period: params.period,
            accountIds: params.accountIds.length > 0 ? params.accountIds.join(',') : 'ALL',
            type: params.type,
          },
        }
      )
    ),

  getRecapSettings: () =>
    unwrap(httpClient.get<ApiResponse<RecapSettingsData>>('/insights/recap/settings')),

  updateRecapSettings: (payload: RecapSettingsData) =>
    unwrap(httpClient.put<ApiResponse<RecapSettingsData>>('/insights/recap/settings', payload)),

  getTransactionHistory: (filter: TransactionHistoryFilter) =>
    unwrap(
      httpClient.get<ApiResponse<TransactionHistoryData>>('/transactions/history', {
        params: {
          month: filter.monthKey ?? undefined,
          sourceIds: filter.sourceIds.length > 0 ? filter.sourceIds.join(',') : undefined,
          periodPreset: filter.periodPreset ?? undefined,
          startDate: filter.customStartDate ?? undefined,
          endDate: filter.customEndDate ?? undefined,
          methods: filter.methods.length > 0 ? filter.methods.join(',') : undefined,
          statuses: filter.statuses.length > 0 ? filter.statuses.join(',') : undefined,
        },
      })
    ),

  sendAssistantMessage: (payload: AssistantChatRequest, signal?: AbortSignal) =>
    unwrap(
      httpClient.post<ApiResponse<AssistantChatResponse>>('/assistant/chat', payload, {
        signal,
        timeout: ASSISTANT_CHAT_TIMEOUT_MS,
      })
    ),

  transcribeAssistantVoice: (payload: AssistantVoiceRequest, signal?: AbortSignal) =>
    unwrap(
      httpClient.post<ApiResponse<AssistantVoiceTranscribeResponse>>(
        '/assistant/voice/transcribe',
        buildVoiceFormData(payload, false),
        { signal, timeout: ASSISTANT_VOICE_TIMEOUT_MS }
      )
    ),

  sendAssistantVoice: (payload: AssistantVoiceRequest, signal?: AbortSignal) =>
    unwrap(
      httpClient.post<ApiResponse<AssistantVoiceResponse>>(
        '/assistant/voice',
        buildVoiceFormData(payload, true),
        { signal, timeout: ASSISTANT_VOICE_TIMEOUT_MS }
      )
    ),

  inquireTopupBill: (payload: AssistantTopupBillInquiryRequest) =>
    unwrap(httpClient.post<ApiResponse<AssistantChatResponse>>('/assistant/topup-bill/inquiry', payload)),

  executeAssistantTopupBill: (
    payload: AssistantTopupBillExecuteRequest,
    idempotencyKey: string
  ) =>
    unwrap(
      httpClient.post<ApiResponse<TransferReceiptData>>(
        '/assistant/topup-bill/execute',
        payload,
        {
          headers: {
            'Idempotency-Key': idempotencyKey,
          },
        }
      )
    ),

  createSplitBill: (payload: SplitBillCreateRequest) =>
    unwrap(httpClient.post<ApiResponse<SplitBillRecord>>('/assistant/split-bill', payload)),

  getRecurringSchedules: () =>
    unwrap(httpClient.get<ApiResponse<RecurringScheduleItem[]>>('/assistant/recurring')),

  createRecurringSchedule: (payload: RecurringScheduleCreateRequest) =>
    unwrap(
      httpClient.post<ApiResponse<RecurringScheduleItem>>('/assistant/recurring', payload)
    ),

  deleteRecurringSchedule: async (id: string) => {
    await httpClient.delete<ApiResponse<null>>(
      `/assistant/recurring/${encodeURIComponent(id)}`
    );
  },

  prepareRecurringExecution: (scheduleId: string) =>
    unwrap(
      httpClient.post<ApiResponse<import('./types').AssistantTransferPayload>>(
        `/assistant/recurring/${encodeURIComponent(scheduleId)}/prepare`
      )
    ),

  getRewardsWallet: () =>
    unwrap(httpClient.get<ApiResponse<RewardsWalletData>>('/assistant/rewards')),

  acceptQuest: (questId: string) =>
    unwrap(
      httpClient.post<ApiResponse<QuestItem>>(
        `/assistant/quests/${encodeURIComponent(questId)}/accept`
      )
    ),

  claimQuestReward: (questId: string) =>
    unwrap(
      httpClient.post<ApiResponse<RewardsWalletData>>(
        `/assistant/quests/${encodeURIComponent(questId)}/claim`
      )
    ),

  redeemVoucher: (voucherId: string) =>
    unwrap(
      httpClient.post<ApiResponse<VoucherItem>>(
        `/assistant/vouchers/${encodeURIComponent(voucherId)}/redeem`
      )
    ),

  updatePinnedBadges: (pinnedBadgeIds: string[]) =>
    unwrap(
      httpClient.put<ApiResponse<RewardsWalletData>>('/assistant/profile/badges', {
        pinnedBadgeIds,
      })
    ),

  getWondrWrapped: (period?: string) =>
    unwrap(
      httpClient.get<ApiResponse<WondrWrappedData>>('/assistant/wrapped', {
        params: period ? { period } : undefined,
      })
    ),

  scanReceiptForSplitBill: (sampleId?: string) =>
    unwrap(
      httpClient.post<ApiResponse<ReceiptScanResponse>>(
        '/assistant/split-bill/scan-receipt',
        { sampleId }
      )
    ),

  getAssistantPrivacySettings: () =>
    unwrap(
      httpClient.get<ApiResponse<AssistantPrivacySettings>>('/assistant/privacy')
    ),

  updateAssistantPrivacySettings: (payload: AssistantPrivacyUpdateRequest) =>
    unwrap(
      httpClient.put<ApiResponse<AssistantPrivacySettings>>(
        '/assistant/privacy',
        payload
      )
    ),

  clearAssistantMemory: () =>
    unwrap(
      httpClient.post<ApiResponse<AssistantPrivacySettings>>(
        '/assistant/privacy/clear-memory'
      )
    ),

  getGrowthOverview: () =>
    unwrap(httpClient.get<ApiResponse<GrowthOverviewData>>('/growth/overview')),

  getRecipients: (params: GetRecipientsParams) =>
    unwrap(
      httpClient.get<ApiResponse<RecipientsListData>>('/transfers/recipients', {
        params,
      })
    ),

  saveRecipient: (payload: SaveRecipientRequest) =>
    unwrap(httpClient.post<ApiResponse<SaveRecipientData>>('/transfers/recipients', payload)),

  getBanks: () => unwrap(httpClient.get<ApiResponse<BankItem[]>>('/transfers/banks')),

  inquiryTransfer: (payload: TransferInquiryRequest) =>
    unwrap(httpClient.post<ApiResponse<TransferInquiryData>>('/transfers/inquiry', payload)),

  executeTransfer: (payload: TransferExecuteRequest, idempotencyKey: string) =>
    unwrap(
      httpClient.post<ApiResponse<TransferReceiptData>>('/transfers/execute', payload, {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      })
    ),

  executeQrisPayment: (payload: QrisPaymentExecuteRequest, idempotencyKey: string) =>
    unwrap(
      httpClient.post<ApiResponse<TransferReceiptData>>('/qris/pay', payload, {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      })
    ),
};
