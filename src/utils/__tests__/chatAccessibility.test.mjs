import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  describeAssistantCard,
  describeChatMessage,
  describeRecipientCandidate,
  describeTopupOption,
} from '../../features/assistant/utils/chatAccessibility.ts';
import {
  describeRecordingStatus,
  formatTimer,
  getRecordingCountdown,
  recordedDurationSec,
} from '../../features/assistant/utils/voiceRecording.ts';

const account = { id: 'acc_1', productName: 'Taplus Muda', effectiveBalance: 1500000 };

describe('chat accessibility labels', () => {
  it('says who is speaking', () => {
    assert.equal(
      describeChatMessage({ id: '1', sender: 'ASSISTANT', text: 'Halo!' }),
      'NARA: Halo!'
    );
    assert.equal(
      describeChatMessage({ id: '2', sender: 'USER', text: 'Cek quest' }),
      'Kamu: Cek quest'
    );
    assert.equal(
      describeChatMessage({
        id: '3',
        sender: 'USER',
        text: 'isi ovo',
        isVoice: true,
        voiceDurationSec: 4,
      }),
      'Pesan suara kamu, 4 detik: isi ovo'
    );
  });

  it("summarises a transfer draft with the backend's numbers and only the last 4 digits", () => {
    const label = describeAssistantCard({
      kind: 'TRANSFER_INTENT',
      inquiry: {
        recipient: {
          accountHolderName: 'Budi Santoso',
          bankName: 'BNI',
          accountNumber: '1234567890',
        },
      },
      sourceAccount: account,
      amount: 200000,
      adminFee: 2500,
      isExtremeAmount: false,
    });
    assert.equal(
      label,
      'Draf transfer ke Budi Santoso, BNI rekening berakhiran 7890. ' +
        'Nominal Rp200.000, biaya admin Rp2.500, total Rp202.500 dari Taplus Muda.'
    );
    assert.ok(!label.includes('1234567890'));
  });

  it('summarises a top-up draft', () => {
    const label = describeAssistantCard({
      kind: 'TOPUP_BILL_INTENT',
      option: {
        category: 'EWALLET',
        providerName: 'OVO',
        customerLabel: 'OVO Pribadi',
        adminFee: 1000,
      },
      amount: 100000,
      sourceAccount: account,
      inquiryToken: 'tok',
    });
    assert.equal(
      label,
      'Draf top-up OVO untuk OVO Pribadi. Nominal Rp100.000, biaya admin Rp1.000, ' +
        'total Rp101.000 dari Taplus Muda.'
    );
  });

  it('leaves list cards to their row labels', () => {
    assert.equal(describeAssistantCard(null), null);
    assert.equal(
      describeAssistantCard({
        kind: 'DISAMBIGUATION',
        queryName: 'Andi',
        amount: null,
        candidates: [],
      }),
      null
    );
    assert.equal(
      describeRecipientCandidate({
        accountHolderName: 'Andi Wijaya',
        bankName: 'BCA',
        last4Digits: '4321',
      }),
      'Pilih Andi Wijaya, BCA rekening berakhiran 4321'
    );
    assert.equal(
      describeTopupOption({ customerLabel: 'Rumah', providerName: 'PLN', billAmount: 350000 }),
      'Pilih Rumah, PLN, tagihan Rp350.000'
    );
  });
});

describe('voice recording limit', () => {
  it('counts down during the last 5 seconds of the 30-second cap', () => {
    assert.deepEqual(getRecordingCountdown(10), { secondsLeft: 20, isNearLimit: false });
    assert.deepEqual(getRecordingCountdown(25), { secondsLeft: 5, isNearLimit: true });
    assert.deepEqual(getRecordingCountdown(31), { secondsLeft: 0, isNearLimit: true });
    assert.equal(
      describeRecordingStatus(getRecordingCountdown(27)),
      'Berhenti otomatis dalam 3 dtk'
    );
    assert.equal(describeRecordingStatus(getRecordingCountdown(3)), 'Sedang merekam audio...');
  });

  it('reports a duration between 1 second and the cap', () => {
    assert.equal(recordedDurationSec(0), 1);
    assert.equal(recordedDurationSec(4400), 4);
    assert.equal(recordedDurationSec(30600), 30);
    assert.equal(formatTimer(30), '00:30');
    assert.equal(formatTimer(-2), '00:00');
  });
});
