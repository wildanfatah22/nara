import { httpClient } from './client';
import type {
  AccountItem,
  ApiResponse,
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
  RecapSettingsData,
  RecipientsListData,
  RefreshTokenData,
  RefreshTokenRequest,
  SaveRecipientData,
  SaveRecipientRequest,
  TransactionHistoryData,
  TransactionHistoryFilter,
  TransferExecuteRequest,
  TransferInquiryData,
  TransferInquiryRequest,
  TransferReceiptData,
  WondrApiService,
} from './types';

async function unwrap<T>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await promise;
  return response.data.data;
}

export const realApiService: WondrApiService = {
  login: (payload: LoginRequest) =>
    unwrap(httpClient.post<ApiResponse<AuthSessionData>>('/auth/login', payload)),

  biometricLogin: (payload: BiometricLoginRequest) =>
    unwrap(httpClient.post<ApiResponse<AuthSessionData>>('/auth/biometric', payload)),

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
};
