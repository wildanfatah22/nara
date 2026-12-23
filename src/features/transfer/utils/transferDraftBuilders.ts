import type { TransferDraft } from '@/app/navigation/types';
import type {
  AccountItem,
  AssistantTopupBillPayload,
  AssistantTransferPayload,
  TransferInquiryData,
  TransferMethodOption,
  TransferPurposeOption,
} from '@/services/api/types';
import { formatIDR, getInitials } from '@/utils/formatters';

/** Server-side inquiry/draft lifetime (single-use token, 5 minutes). */
export const INQUIRY_TTL_MS = 5 * 60 * 1000;

const ASSISTANT_NOTE = 'Via Sahabat Wondr';
const DEFAULT_PURPOSE: TransferPurposeOption = { code: 'OTHERS', label: 'Lainnya' };

function inquiryExpiry(now: number = Date.now()): string {
  return new Date(now + INQUIRY_TTL_MS).toISOString();
}

function sourceAccountFields(account: AccountItem) {
  return {
    sourceAccountId: account.id,
    sourceProductName: account.productName,
    sourceAccountNumber: account.accountNumber,
    sourceBalance: account.effectiveBalance,
  };
}

/**
 * Picks the transfer method whose fee matches the one the backend quoted, falling back to the
 * first offered method. The fee itself always comes from the server, never from the client.
 */
function resolveQuotedMethod(
  methods: TransferMethodOption[],
  quotedFee: number
): TransferMethodOption | undefined {
  return methods.find((method) => method.adminFee === quotedFee) ?? methods[0];
}

/** Draft for a transfer prepared by the assistant (chat card or recurring schedule). */
export function draftFromAssistantTransfer(
  payload: AssistantTransferPayload,
  options: { intentId?: string; note?: string } = {}
): TransferDraft {
  const method = resolveQuotedMethod(payload.inquiry.availableMethods, payload.adminFee);
  const purpose =
    payload.inquiry.purposes.find((p) => p.code === DEFAULT_PURPOSE.code) ?? DEFAULT_PURPOSE;

  return {
    inquiry: payload.inquiry,
    ...sourceAccountFields(payload.sourceAccount),
    amount: payload.amount,
    transferMethod: method?.code ?? 'BI_FAST',
    transferMethodLabel: method?.label ?? `Biaya admin ${formatIDR(payload.adminFee)}`,
    adminFee: payload.adminFee,
    purposeCode: purpose.code,
    purposeLabel: purpose.label,
    note: options.note ?? ASSISTANT_NOTE,
    extremeWarningText: payload.extremeWarningText,
    assistantContext: options.intentId
      ? { intentId: options.intentId, kind: 'TRANSFER' }
      : undefined,
  };
}

/**
 * Draft for an e-wallet top-up or bill payment prepared by the assistant. The payload carries no
 * expiry, so it is counted from `issuedAt` (when NARA made the draft), not from the tap.
 */
export function draftFromTopupBill(
  payload: AssistantTopupBillPayload,
  intentId: string,
  issuedAt: number = Date.now()
): TransferDraft {
  const { option } = payload;
  const isEwallet = option.category === 'EWALLET';

  return {
    inquiry: {
      inquiryToken: payload.inquiryToken,
      expiresAt: inquiryExpiry(issuedAt),
      recipient: {
        accountHolderName: option.customerLabel,
        bankCode: option.providerCode,
        bankName: option.providerName,
        accountNumber: option.customerId,
        initials: getInitials(option.providerName),
      },
      availableMethods: [],
      purposes: [],
    },
    ...sourceAccountFields(payload.sourceAccount),
    amount: payload.amount,
    // Not sent for top-up/bill execute; kept for the shared draft shape.
    transferMethod: 'BI_FAST',
    transferMethodLabel: isEwallet ? 'Top-up E-Wallet' : 'Pembayaran Tagihan',
    adminFee: option.adminFee,
    purposeCode: 'PURCHASE',
    purposeLabel: option.providerName,
    note: ASSISTANT_NOTE,
    assistantContext: {
      intentId,
      kind: isEwallet ? 'EWALLET' : 'BILL',
      optionId: option.id,
      providerName: option.providerName,
    },
  };
}

export interface QrisDraftInput {
  merchantName: string;
  categoryCode: string;
  categoryName: string;
  sourceAccount: AccountItem;
  amount: number;
  voucherId: string | null;
  discountAmount: number;
}

/** Draft for a QRIS merchant payment (QRIS is free of admin fees). */
export function draftFromQris(input: QrisDraftInput, now: number = Date.now()): TransferDraft {
  return {
    inquiry: {
      inquiryToken: `qris_${now}`,
      expiresAt: inquiryExpiry(now),
      recipient: {
        accountHolderName: input.merchantName,
        bankCode: 'QRIS',
        bankName: 'QRIS Merchant',
        accountNumber: input.categoryName,
        initials: getInitials(input.merchantName),
      },
      availableMethods: [{ code: 'BI_FAST', label: 'QRIS Instan (Rp0)', adminFee: 0 }],
      purposes: [{ code: 'PURCHASE', label: 'Pembayaran Merchant QRIS' }],
    },
    ...sourceAccountFields(input.sourceAccount),
    amount: input.amount,
    transferMethod: 'BI_FAST',
    transferMethodLabel: 'QRIS Instan (Bebas Biaya)',
    adminFee: 0,
    purposeCode: 'PURCHASE',
    purposeLabel: input.categoryName,
    note: '',
    assistantContext: {
      intentId: `intent_qris_${now}`,
      kind: 'QRIS',
      qrisPayload: {
        merchantName: input.merchantName,
        categoryCode: input.categoryCode,
        categoryName: input.categoryName,
        voucherId: input.voucherId,
        originalAmount: input.amount,
        discountAmount: input.discountAmount,
      },
    },
  };
}

export interface ManualTransferDraftInput {
  inquiry: TransferInquiryData;
  sourceAccount: AccountItem;
  amount: number;
  method: TransferMethodOption;
  purpose: TransferPurposeOption;
  note: string;
}

/** Draft for a transfer the user filled in by hand (Transfer Detail screen). */
export function draftFromManualTransfer(input: ManualTransferDraftInput): TransferDraft {
  return {
    inquiry: input.inquiry,
    ...sourceAccountFields(input.sourceAccount),
    amount: input.amount,
    transferMethod: input.method.code,
    transferMethodLabel: input.method.label,
    adminFee: input.method.adminFee,
    purposeCode: input.purpose.code,
    purposeLabel: input.purpose.label,
    note: input.note.trim(),
  };
}
