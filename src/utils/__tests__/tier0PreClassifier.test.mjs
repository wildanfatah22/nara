import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classifyTier0Command } from '@/features/assistant/utils/tier0PreClassifier';

describe('tier0PreClassifier', () => {
  it('gives no transfer hint for messages the backend refuses with a fixed reply', () => {
    for (const text of [
      'pin aku 123456 transfer ke siti 50rb',
      'transfer 100rb buat deposit slot gacor',
      'top up ml 50rb',
      'minta uang ke budi 50rb',
      'transfer ke rekening sendiri 500rb',
      'kirim salam ke ibu',
    ]) {
      const res = classifyTier0Command(text);
      assert.equal(res.intentHint, undefined, text);
      assert.equal(res.optimisticReaction.mood, 'thinking', text);
    }
    // An ordinary transfer is unaffected.
    assert.equal(classifyTier0Command('transfer ke siti 50rb').intentHint?.tier0Action, 'TRANSFER');
  });

  it('classifies transfer commands with extracted amount, recipient hint, and confident mood', () => {
    const res = classifyTier0Command('Transfer ke Siti 200rb', 'QUICK_PROMPT');
    assert.equal(res.intentHint?.tier0Action, 'TRANSFER');
    assert.equal(res.intentHint?.extractedAmount, 200000);
    assert.equal(res.intentHint?.recipientHint, 'Siti');
    assert.equal(res.intentHint?.confidence, 'HIGH');
    assert.equal(res.intentHint?.source, 'QUICK_PROMPT');
    assert.equal(res.optimisticReaction.mood, 'confident');
    assert.ok(res.optimisticReaction.captionHint.includes('Siti'));
    // The client must never mint banking tokens (inquiryToken comes from the backend).
    assert.equal('inquiryToken' in (res.intentHint ?? {}), false);
  });

  it('classifies topup, mutation, anomaly, quest, split bill, and recurring commands', () => {
    assert.equal(
      classifyTier0Command('Isi GoPay 100rb').intentHint?.tier0Action,
      'TOPUP_BILL'
    );
    assert.equal(
      classifyTier0Command('Bulan ini habis berapa buat makan?').intentHint?.tier0Action,
      'MUTATION_QUERY'
    );
    assert.equal(
      classifyTier0Command('Kenapa pengeluaran bulan ini bengkak?').intentHint?.tier0Action,
      'SPENDING_ANOMALY'
    );
    const quest = classifyTier0Command('Cek progres quest aku');
    assert.equal(quest.intentHint?.tier0Action, 'QUEST_PROGRESS');
    assert.equal(quest.optimisticReaction.mood, 'encouraging');

    assert.equal(
      classifyTier0Command('Split bill Resto Menteng ke Siti dan Dewi').intentHint?.tier0Action,
      'SPLIT_BILL'
    );
    const recurring = classifyTier0Command(
      'Jadwalin transfer uang kos 1,5jt ke Dewi tiap tanggal 1'
    );
    assert.equal(recurring.intentHint?.tier0Action, 'RECURRING');
    assert.equal(recurring.optimisticReaction.mood, 'calm');
  });

  it('omits intentHint and falls back to thinking mood for ambiguous text', () => {
    const unknown = classifyTier0Command('Halo NARA apa kabar?');
    assert.equal(unknown.intentHint, undefined);
    assert.equal(unknown.optimisticReaction.mood, 'thinking');
  });

  it('uses calm reaction with no intentHint for bot frustration, profanity, or venting without banking intent', () => {
    for (const text of ['lu bego banget', 'anjing lu', 'apasi gajelas', 'kesel banget gue']) {
      const res = classifyTier0Command(text);
      assert.equal(res.intentHint, undefined, text);
      assert.equal(res.optimisticReaction.mood, 'calm', text);
    }
    // Real banking intent with harsh words still gets classified normally.
    assert.equal(
      classifyTier0Command('bego banget gue kok pengeluaran bulan ini bengkak').intentHint
        ?.tier0Action,
      'SPENDING_ANOMALY'
    );
  });
});
