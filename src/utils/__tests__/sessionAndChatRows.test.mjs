import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canRestoreSession, shouldLogoutOnResume } from '../sessionIdle.ts';
import {
  assistantNotice,
  buildChatRows,
  chatSuccessText,
  successNotice,
} from '../../features/assistant/utils/chatMessages.ts';

const FIVE_MIN = 5 * 60 * 1000;

describe('canRestoreSession', () => {
  const now = Date.parse('2026-12-21T03:00:00.000Z');

  it('restores a session closed less than the idle timeout ago', () => {
    assert.equal(canRestoreSession(true, now - 60_000, now, FIVE_MIN), true);
  });

  it('drops a session closed longer ago, left in the foreground, or logged out', () => {
    assert.equal(canRestoreSession(true, now - FIVE_MIN - 1, now, FIVE_MIN), false);
    assert.equal(canRestoreSession(true, null, now, FIVE_MIN), false);
    assert.equal(canRestoreSession(false, now - 60_000, now, FIVE_MIN), false);
  });
});

describe('shouldLogoutOnResume', () => {
  it('keeps the session when the app never went to the background', () => {
    assert.equal(shouldLogoutOnResume(null, Date.now(), FIVE_MIN), false);
  });

  it('keeps the session after a short app switch, however long the user was in the app', () => {
    const now = 1_000_000_000;
    assert.equal(shouldLogoutOnResume(now - 30_000, now, FIVE_MIN), false);
  });

  it('logs out once the time away exceeds the idle timeout', () => {
    const now = 1_000_000_000;
    assert.equal(shouldLogoutOnResume(now - FIVE_MIN - 1, now, FIVE_MIN), true);
    assert.equal(shouldLogoutOnResume(now - FIVE_MIN, now, FIVE_MIN), false);
  });
});

describe('buildChatRows', () => {
  const msg = (id, sender) => ({ id, sender, text: id });

  it('marks the first message of each sender run', () => {
    const rows = buildChatRows(
      [msg('a', 'ASSISTANT'), msg('b', 'USER'), msg('c', 'USER'), msg('d', 'ASSISTANT')],
      false
    );
    assert.deepEqual(
      rows.map((r) => r.isFirstInGroup),
      [true, true, false, true]
    );
  });

  it('shows follow-ups only under the last message and not while NARA is thinking', () => {
    const messages = [msg('a', 'ASSISTANT'), msg('b', 'USER')];
    assert.deepEqual(
      buildChatRows(messages, false).map((r) => r.showFollowUps),
      [false, true]
    );
    assert.deepEqual(
      buildChatRows(messages, true).map((r) => r.showFollowUps),
      [false, false]
    );
  });

  it('keeps the original message objects (memoized bubbles compare by reference)', () => {
    const messages = [msg('a', 'ASSISTANT')];
    assert.equal(buildChatRows(messages, false)[0].item, messages[0]);
  });
});

describe('chat message tone and success note', () => {
  const receipt = {
    amount: 200000,
    recipient: { accountHolderName: 'SITI RAHMAWATI', bankName: 'BNI' },
  };

  it('marks failures as errors and stamps the time', () => {
    const notice = assistantNotice('Koneksi terputus.');
    assert.equal(notice.tone, 'error');
    assert.equal(typeof notice.createdAt, 'number');
    assert.equal(successNotice('ok').tone, 'success');
  });

  it('describes a transfer, an e-wallet top-up and a QRIS payment', () => {
    assert.equal(
      chatSuccessText({ assistantContext: { intentId: 'i', kind: 'TRANSFER' } }, receipt),
      'Transfer Rp200.000 ke SITI RAHMAWATI berhasil. Bukti ada di riwayat.'
    );
    assert.equal(
      chatSuccessText(
        { assistantContext: { intentId: 'i', kind: 'EWALLET', providerName: 'GoPay' } },
        { ...receipt, amount: 50000 }
      ),
      'Top-up GoPay Rp50.000 berhasil. Bukti ada di riwayat.'
    );
    assert.equal(
      chatSuccessText(
        {
          assistantContext: {
            intentId: 'i',
            kind: 'QRIS',
            qrisPayload: { merchantName: 'Kopi Kenangan' },
          },
        },
        { ...receipt, amount: 25000 }
      ),
      'Pembayaran Rp25.000 ke Kopi Kenangan berhasil. Bukti ada di riwayat.'
    );
  });
});
