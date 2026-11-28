import type {
  RecapType,
  TransferInquiryData,
  TransferMethodCode,
  TransferReceiptData,
} from '@/services/api/types';

export interface TransferDraft {
  inquiry: TransferInquiryData;
  sourceAccountId: string;
  sourceProductName: string;
  sourceAccountNumber: string;
  sourceBalance: number;
  amount: number;
  transferMethod: TransferMethodCode;
  transferMethodLabel: string;
  adminFee: number;
  purposeCode: string;
  purposeLabel: string;
  note: string;
  extremeWarningText?: string;
  assistantContext?: {
    intentId: string;
    kind: 'TRANSFER' | 'EWALLET' | 'BILL';
    optionId?: string;
    providerName?: string;
  };
}

export type RootStackParamList = {
  Splash: undefined;
  PreLogin: undefined;
  AuthLogin: undefined;
  Dashboard: undefined;
  SahabatWondr: undefined;
  RewardsWallet: undefined;
  InsightDetail: { insightId: string };
  RekapDetail: undefined;
  CategoryTransactions: {
    categoryCode: string;
    categoryName: string;
    type: RecapType;
    period: string;
  };
  RecapSettings: undefined;
  TransactionHistory: undefined;
  TransactionFilter: undefined;
  TransferHub: undefined;
  NewRecipient: undefined;
  TransferDetail: { inquiry: TransferInquiryData };
  TransferConfirm: { draft: TransferDraft };
  PinVerification: { draft: TransferDraft; idempotencyKey: string };
  TransferSuccess: { receipt: TransferReceiptData; bankCode: string };
};
