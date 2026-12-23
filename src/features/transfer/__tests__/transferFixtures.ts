import type { TransferDraft } from '@/app/navigation/types';
import type { TransferReceiptData } from '@/services/api/types';

/** A BI-FAST transfer draft; `minutesLeft` <= 0 makes it already expired. */
export function makeDraft(minutesLeft = 5, overrides: Partial<TransferDraft> = {}): TransferDraft {
  return {
    inquiry: {
      inquiryToken: 'inq_test',
      expiresAt: new Date(Date.now() + minutesLeft * 60_000).toISOString(),
      recipient: {
        accountHolderName: 'SITI RAHMAWATI',
        bankCode: '009',
        bankName: 'BNI',
        accountNumber: '2000000005',
        initials: 'SR',
      },
      availableMethods: [],
      purposes: [],
    },
    sourceAccountId: 'acc_01',
    sourceProductName: 'TAPLUS BNI',
    sourceAccountNumber: '1000000001',
    sourceBalance: 12_500_000,
    amount: 200_000,
    transferMethod: 'BI_FAST',
    transferMethodLabel: 'BI-FAST',
    adminFee: 2_500,
    purposeCode: 'OTHERS',
    purposeLabel: 'Lainnya',
    note: '',
    ...overrides,
  };
}

export const receipt: TransferReceiptData = {
  refId: 'REF123',
  status: 'SUCCESS',
  timestamp: '2026-12-22T10:00:00+07:00',
  formattedTimestamp: '22 Des 2026, 10:00 WIB',
  amount: 200_000,
  adminFee: 2_500,
  totalAmount: 202_500,
  recipient: {
    accountHolderName: 'SITI RAHMAWATI',
    bankName: 'BNI',
    accountNumber: '2000000005',
    isSaved: true,
  },
  sourceAccount: {
    productName: 'TAPLUS BNI',
    maskedAccountNumber: '******001',
    remainingBalance: 12_297_500,
  },
};
