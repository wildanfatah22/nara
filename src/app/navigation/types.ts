import type {
  RecapType,
  TransactionHistoryItem,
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
  /** Started from a NARA chat card: on success NARA notes it in the chat. */
  fromChat?: boolean;
  assistantContext?: {
    intentId: string;
    kind: 'TRANSFER' | 'EWALLET' | 'BILL' | 'QRIS';
    optionId?: string;
    providerName?: string;
    qrisPayload?: {
      merchantName: string;
      categoryCode: string;
      categoryName: string;
      voucherId?: string | null;
      originalAmount: number;
      discountAmount: number;
    };
  };
}

export type RootStackParamList = {
  Splash: undefined;
  PreLogin: undefined;
  AuthLogin: undefined;
  /** Firestore banner admin, reached by long-pressing the app version on PreLogin. */
  ContentAdmin: undefined;
  Dashboard: undefined;
  Portfolio: undefined;
  AllAccounts: { initialTab?: 'SAVINGS' | 'CREDIT_CARD' } | undefined;
  AccountInfo: { accountId: string };
  PensionDetail: undefined;
  SahabatWondr: { initialPrompt?: string; autoStartVoice?: boolean } | undefined;
  SahabatProfile: undefined;
  PrivacyVault: undefined;
  RewardsWallet: undefined;
  WondrWrapped: undefined;
  QrisScanner: undefined;
  BranchLocator: undefined;
  QrisPayment:
    | {
        merchantName?: string;
        merchantPan?: string;
        merchantLocation?: string;
        categoryCode?: string;
        categoryName?: string;
      }
    | undefined;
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
  /** The row itself: there is no per-transaction endpoint, and the item is plain data. */
  TransactionDetail: { item: TransactionHistoryItem };
  TransactionFilter: undefined;
  TransferHub: undefined;
  NewRecipient: undefined;
  TransferDetail: { inquiry: TransferInquiryData };
  TransferConfirm: { draft: TransferDraft };
  PinVerification: { draft: TransferDraft; idempotencyKey: string };
  TransferSuccess: {
    receipt: TransferReceiptData;
    bankCode: string;
    fromChat?: boolean;
    /** Shown as "Biaya {label}" (the receipt itself carries no method). */
    methodLabel?: string;
    /** Non-transfer debits (top-up, bill, QRIS) reuse this receipt; absent = plain transfer. */
    kind?: NonNullable<TransferDraft['assistantContext']>['kind'];
  };
  EwalletList: undefined;
  EwalletLink: { providerCode: string; providerName?: string };
  EwalletTopup: { providerCode: string };
  TopupConfirm: { draft: TransferDraft };
  /** `phoneNumber` is set only when the user typed one (no number on file). */
  EwalletVerify: { providerCode: string; providerName?: string; phoneNumber?: string };
};
