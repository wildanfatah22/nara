import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  INQUIRY_TTL_MS,
  draftFromAssistantTransfer,
  draftFromManualTransfer,
  draftFromQris,
  draftFromTopupBill,
} from '../../features/transfer/utils/transferDraftBuilders.ts';

const account = {
  id: 'acc_1',
  productName: 'BNI Taplus',
  accountNumber: '1234567890',
  maskedAccountNumber: '•••• 7890',
  isPrimary: true,
  currency: 'IDR',
  effectiveBalance: 2_000_000,
  cardTheme: 'orange',
};

const inquiry = {
  inquiryToken: 'inq_1',
  expiresAt: '2026-12-07T10:05:00.000Z',
  recipient: {
    accountHolderName: 'Siti Rahma',
    bankCode: '014',
    bankName: 'BCA',
    accountNumber: '9988776655',
    initials: 'SR',
  },
  availableMethods: [
    { code: 'BI_FAST', label: 'BI-FAST', adminFee: 2500 },
    { code: 'ONLINE', label: 'Transfer Online', adminFee: 6500 },
  ],
  purposes: [
    { code: 'OTHERS', label: 'Lainnya' },
    { code: 'PURCHASE', label: 'Pembelian' },
  ],
};

describe('draftFromAssistantTransfer', () => {
  it('uses the method whose fee matches the quoted fee', () => {
    const draft = draftFromAssistantTransfer(
      { inquiry, sourceAccount: account, amount: 50_000, adminFee: 6500 },
      { intentId: 'intent_1' }
    );
    assert.equal(draft.transferMethod, 'ONLINE');
    assert.equal(draft.adminFee, 6500);
    assert.equal(draft.amount, 50_000);
    assert.equal(draft.sourceAccountId, 'acc_1');
    assert.equal(draft.sourceBalance, 2_000_000);
    assert.equal(draft.purposeCode, 'OTHERS');
    assert.deepEqual(draft.assistantContext, { intentId: 'intent_1', kind: 'TRANSFER' });
  });

  it('keeps the server fee even when no method matches it', () => {
    const draft = draftFromAssistantTransfer({
      inquiry,
      sourceAccount: account,
      amount: 10_000,
      adminFee: 1000,
    });
    assert.equal(draft.adminFee, 1000);
    assert.equal(draft.transferMethod, 'BI_FAST');
    assert.equal(draft.assistantContext, undefined);
  });
});

describe('draftFromTopupBill', () => {
  it('copies provider, customer and fee from the payload', () => {
    const before = Date.now();
    const draft = draftFromTopupBill(
      {
        inquiryToken: 'tb_1',
        sourceAccount: account,
        amount: 100_000,
        option: {
          id: 'opt_gopay',
          category: 'EWALLET',
          providerCode: 'GOPAY',
          providerName: 'GoPay',
          customerId: '081234567890',
          customerLabel: 'GoPay Nara',
          adminFee: 1000,
        },
      },
      'intent_tb'
    );
    assert.equal(draft.inquiry.inquiryToken, 'tb_1');
    assert.equal(draft.inquiry.recipient.accountNumber, '081234567890');
    assert.equal(draft.adminFee, 1000);
    assert.equal(draft.transferMethodLabel, 'Top-up E-Wallet');
    assert.equal(draft.assistantContext?.kind, 'EWALLET');
    assert.equal(draft.assistantContext?.optionId, 'opt_gopay');
    const expiresAt = Date.parse(draft.inquiry.expiresAt);
    assert.ok(expiresAt >= before + INQUIRY_TTL_MS);
  });
});

describe('draftFromQris', () => {
  it('is fee-free and carries the voucher context', () => {
    const now = Date.parse('2026-12-07T03:00:00.000Z');
    const draft = draftFromQris(
      {
        merchantName: 'Kopi Senja',
        categoryCode: 'FOOD',
        categoryName: 'Makanan & Minuman',
        sourceAccount: account,
        amount: 45_000,
        voucherId: 'v_1',
        discountAmount: 5000,
      },
      now
    );
    assert.equal(draft.adminFee, 0);
    assert.equal(draft.inquiry.expiresAt, new Date(now + INQUIRY_TTL_MS).toISOString());
    assert.equal(draft.assistantContext?.kind, 'QRIS');
    assert.equal(draft.assistantContext?.qrisPayload?.voucherId, 'v_1');
    assert.equal(draft.assistantContext?.qrisPayload?.originalAmount, 45_000);
  });
});

describe('draftFromManualTransfer', () => {
  it('takes method fee and purpose from the user selection and trims the note', () => {
    const draft = draftFromManualTransfer({
      inquiry,
      sourceAccount: account,
      amount: 250_000,
      method: inquiry.availableMethods[0],
      purpose: inquiry.purposes[1],
      note: '  arisan  ',
    });
    assert.equal(draft.adminFee, 2500);
    assert.equal(draft.transferMethodLabel, 'BI-FAST');
    assert.equal(draft.purposeCode, 'PURCHASE');
    assert.equal(draft.note, 'arisan');
  });
});

describe('draftFromTopupBill expiry', () => {
  it('counts the token life from when NARA made the draft, not from the tap', () => {
    const issuedAt = Date.parse('2026-12-22T10:00:00.000Z');
    const draft = draftFromTopupBill(
      {
        inquiryToken: 'tb_2',
        sourceAccount: account,
        amount: 50_000,
        option: {
          id: 'opt_ovo',
          category: 'EWALLET',
          providerCode: 'OVO',
          providerName: 'OVO',
          customerId: '081234567890',
          customerLabel: 'OVO Nara',
          adminFee: 1000,
        },
      },
      'intent_tb2',
      issuedAt
    );
    assert.equal(Date.parse(draft.inquiry.expiresAt), issuedAt + INQUIRY_TTL_MS);
  });
});
