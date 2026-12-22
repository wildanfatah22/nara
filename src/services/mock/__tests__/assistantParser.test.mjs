import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  detectHighLevelIntent,
  extractRecipientQuery,
  parseIndonesianAmount,
  parseMutationCriteria,
  parseRecurringCommand,
  parseSplitBillCommand,
} from '../assistantParser.ts';

describe('assistantParser', () => {
  it('parses informal Indonesian amount expressions', () => {
    assert.equal(parseIndonesianAmount('transfer ke Andi 500rb'), 500_000);
    assert.equal(parseIndonesianAmount('kirim 500k ke Siti'), 500_000);
    assert.equal(parseIndonesianAmount('isi gopay 1,5 juta'), 1_500_000);
    assert.equal(parseIndonesianAmount('tf ke Dewi setengah juta'), 500_000);
    assert.equal(parseIndonesianAmount('transfer ke Siti Rp 250.000'), 250_000);
    assert.equal(parseIndonesianAmount('transfer ke Siti'), null);
  });

  it('detects Fase 1 & Fase 2 high-level intents accurately', () => {
    assert.equal(detectHighLevelIntent('transfer ke Andi 500rb'), 'TRANSFER');
    assert.equal(detectHighLevelIntent('isi GoPay nomor biasa 100rb'), 'TOPUP_BILL');
    assert.equal(detectHighLevelIntent('bayar listrik rumah bulan ini'), 'TOPUP_BILL');
    assert.equal(
      detectHighLevelIntent('bulan ini habis berapa buat makan?'),
      'MUTATION_QUERY'
    );
    assert.equal(
      detectHighLevelIntent('split bill makan di Resto Menteng ke Siti dan Dewi sama rata'),
      'SPLIT_BILL'
    );
    assert.equal(
      detectHighLevelIntent('ingatkan transfer uang kos 1,5 juta ke Dewi tiap tanggal 1'),
      'RECURRING'
    );
    assert.equal(
      detectHighLevelIntent('kenapa pengeluaran bulan ini bengkak?'),
      'SPENDING_ANOMALY'
    );
    assert.equal(detectHighLevelIntent('cek progres quest aku'), 'QUEST_PROGRESS');
  });

  it('extracts recipient alias from transfer text', () => {
    assert.equal(extractRecipientQuery('transfer ke Andi 500rb'), 'Andi');
    assert.equal(extractRecipientQuery('kirim ke Siti Rahmawati setengah juta'), 'Siti Rahmawati');
  });

  it('parses mutation period and category keywords', () => {
    const food = parseMutationCriteria('bulan ini aku habis berapa buat jajan kopi?');
    assert.equal(food.period, '2026-11');
    assert.equal(food.categoryCode, 'FOOD_BEVERAGE');
    assert.equal(food.keywordFilter, 'KOPI');

    const flight = parseMutationCriteria('pengeluaran tiket pesawat bulan lalu berapa?');
    assert.equal(flight.period, '2026-10');
    assert.equal(flight.keywordFilter, 'PESAWAT');
  });

  it('parses split bill and recurring commands', () => {
    const split = parseSplitBillCommand(
      'split bill makan di Resto Menteng kemarin ke Siti dan Dewi sama rata'
    );
    assert.equal(split.merchantQuery, 'Resto Menteng');
    assert.deepEqual(split.participantNames, ['Siti', 'Dewi']);
    assert.equal(split.equalSplit, true);

    const rec = parseRecurringCommand(
      'ingatkan dan siapkan transfer uang kos 1,5 juta ke Dewi tiap tanggal 1'
    );
    assert.equal(rec.recipientQuery, 'Dewi');
    assert.equal(rec.amount, 1_500_000);
    assert.equal(rec.dayOfMonth, 1);
    assert.equal(rec.schedulePattern, 'MONTHLY_DAY_1');
  });
});

describe('everyday wording (kept in step with Tier0IndonesianParser)', () => {
  it('reads slang units and compound amounts, but never guesses a bare number', () => {
    assert.equal(parseIndonesianAmount('tf ke moci 200rebu'), 200_000);
    assert.equal(parseIndonesianAmount('tf ke moci 2 jeti'), 2_000_000);
    assert.equal(parseIndonesianAmount('tf ke moci 1jt 500rb'), 1_500_000);
    assert.equal(parseIndonesianAmount('tf ke moci 200'), null);
  });

  it('knows more transfer verbs and a recipient without "ke"', () => {
    assert.equal(detectHighLevelIntent('trf ke moci 200k'), 'TRANSFER');
    assert.equal(detectHighLevelIntent('mau ngirim ke moci 200rb'), 'TRANSFER');
    assert.equal(extractRecipientQuery('tf moci 200rb'), 'moci');
    assert.equal(extractRecipientQuery('kirim duit 50rb'), null);
  });
});
