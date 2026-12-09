import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApiClientError } from '../../services/api/types.ts';
import {
  buildWelcomeText,
  resolveAssistantCapabilities,
} from '../../features/assistant/utils/assistantCapabilities.ts';
import { CHAT_FAILURE_TEXT, describeChatFailure } from '../../features/assistant/utils/chatErrors.ts';
import {
  buildAssistantSuggestions,
  buildQuickPrompts,
} from '../../features/assistant/utils/quickPrompts.ts';

function recipient(aliasName) {
  return {
    id: `rcp_${aliasName}`,
    aliasName,
    accountHolderName: aliasName.toUpperCase(),
    initials: aliasName.slice(0, 2).toUpperCase(),
    bankCode: '009',
    bankName: 'BNI',
    accountNumber: '1234567890',
    isSaved: true,
    isFavorite: false,
    lastTransferredAt: null,
  };
}

function wallet(providerName, isLinked) {
  return { providerCode: providerName.toUpperCase(), providerName, isLinked, balance: null };
}

const LIVE = resolveAssistantCapabilities(false);
const MOCK = resolveAssistantCapabilities(true);

describe('assistant capabilities', () => {
  it('turns off features the live backend cannot complete', () => {
    assert.deepEqual(LIVE, {
      splitBill: false,
      recurringSchedules: false,
      receiptScan: false,
      billPayment: false,
    });
    assert.ok(Object.values(MOCK).every(Boolean));
  });

  it('only advertises supported skills in the welcome message', () => {
    const live = buildWelcomeText(LIVE);
    assert.ok(!/split bill|jadwal rutin|tagihan/i.test(live));
    assert.match(live, /transfer, isi e-wallet, atau cek pengeluaran borosmu/);

    const mock = buildWelcomeText(MOCK);
    assert.match(mock, /split bill/);
    assert.match(mock, /jadwal rutin/);
  });
});

describe('buildAssistantSuggestions', () => {
  it('uses recent recipients first, then saved, without duplicates', () => {
    const suggestions = buildAssistantSuggestions(
      [recipient('Budi Santoso'), recipient('budi Wijaya')],
      [recipient('Rina'), recipient('Joko')],
      [wallet('GoPay', false), wallet('OVO', true)]
    );
    assert.deepEqual(suggestions.transferPrompts, [
      'Transfer ke Budi 200rb',
      'Transfer ke Rina 500rb',
    ]);
    assert.equal(suggestions.topupPrompt, 'Isi OVO 100rb');
  });

  it('suggests nothing it would have to invent', () => {
    const suggestions = buildAssistantSuggestions([], [], []);
    assert.deepEqual(suggestions, { transferPrompts: [], topupPrompt: null });
  });
});

describe('buildQuickPrompts', () => {
  const suggestions = { transferPrompts: ['Transfer ke Budi 200rb'], topupPrompt: 'Isi OVO 100rb' };

  it('hides split bill, recurring and bill prompts in live mode', () => {
    const prompts = buildQuickPrompts(suggestions, LIVE);
    assert.deepEqual(prompts.slice(0, 2), ['Transfer ke Budi 200rb', 'Isi OVO 100rb']);
    assert.ok(!prompts.some((p) => /split bill|jadwalin|listrik/i.test(p)));
    assert.ok(prompts.includes('Cek progres quest aku'));
  });

  it('keeps every demo prompt in mock mode', () => {
    const prompts = buildQuickPrompts(suggestions, MOCK);
    assert.ok(prompts.some((p) => /split bill/i.test(p)));
    assert.ok(prompts.some((p) => /jadwalin/i.test(p)));
    assert.ok(prompts.includes('Bayar listrik rumah'));
  });
});

describe('describeChatFailure', () => {
  it('shows the backend message and offers a retry for temporary problems', () => {
    for (const err of [
      new ApiClientError('Koneksi terputus.', 0, 'NETWORK_ERROR'),
      new ApiClientError('Server butuh waktu terlalu lama.', 0, 'TIMEOUT'),
      new ApiClientError('Terlalu banyak permintaan.', 429, 'RATE_LIMITED'),
      new ApiClientError('Terjadi kesalahan server.', 500, 'UNKNOWN_ERROR'),
    ]) {
      assert.deepEqual(describeChatFailure(err), { text: err.message, retryable: true });
    }
  });

  it('does not offer a retry when resending cannot help', () => {
    const maintenance = describeChatFailure(
      new ApiClientError('Fitur ini sedang disiapkan.', 503, 'FEATURE_MAINTENANCE')
    );
    assert.equal(maintenance.retryable, false);

    const invalid = describeChatFailure(
      new ApiClientError('Pesan terlalu panjang.', 400, 'VALIDATION_ERROR')
    );
    assert.deepEqual(invalid, { text: 'Pesan terlalu panjang.', retryable: false });
  });

  it('falls back to the generic text for unknown errors', () => {
    assert.deepEqual(describeChatFailure(new Error('boom')), {
      text: CHAT_FAILURE_TEXT,
      retryable: true,
    });
    assert.equal(
      describeChatFailure(new ApiClientError('  ', 500, 'UNKNOWN_ERROR')).text,
      CHAT_FAILURE_TEXT
    );
  });
});
