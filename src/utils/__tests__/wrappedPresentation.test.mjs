import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildShareCardContent,
  buildTopList,
  buildWrappedShareLines,
  flattenShareCardText,
  easeOutCubic,
  getActivityReaction,
  getBeatForElapsed,
} from '@/features/assistant/utils/wrappedPresentation';

const SAMPLE = {
  period: '2026-11',
  periodLabel: 'November 2026',
  activeDaysCount: 18,
  totalTransactionsCount: 42,
  topCategory: {
    code: 'FNB',
    name: 'Makanan & Minuman',
    sharePct: 38.5,
    totalAmount: 1250000,
    transactionCount: 15,
  },
  topMerchant: {
    name: 'Kopi Kenangan',
    visitCount: 7,
    totalAmount: 210000,
    favoriteCategory: 'FNB',
  },
  peakHourPattern: {
    windowLabel: '18.00 - 21.00 WIB',
    sharePct: 44,
    headline: 'Si Anak Senja',
    insightCopy: 'Sebagian besar transaksimu terjadi sore hari.',
  },
  topPartner: {
    name: 'Siti Rahmawati',
    bankName: 'BNI',
    interactionCount: 5,
    totalAmount: 900000,
  },
  rpgSummary: {
    level: 4,
    xp: 320,
    financialClassTitle: 'Penjaga Dompet',
    financialClassDescription: 'Disiplin menabung.',
    unlockedBadgesCount: 5,
    totalBadgesCount: 12,
    pinnedBadgesCount: 3,
    totalVoucherSaved: 35000,
  },
  personalityTagline: 'Tenang dan terukur',
};

describe('getBeatForElapsed', () => {
  it('maps elapsed time to question / reveal / detail beats', () => {
    assert.equal(getBeatForElapsed(0), 0);
    assert.equal(getBeatForElapsed(899), 0);
    assert.equal(getBeatForElapsed(900), 1);
    assert.equal(getBeatForElapsed(1799), 1);
    assert.equal(getBeatForElapsed(1800), 2);
    assert.equal(getBeatForElapsed(9000), 2);
  });
});

describe('getActivityReaction', () => {
  it('uses fixed tier boundaries', () => {
    assert.equal(getActivityReaction(0), 'Baru mulai!');
    assert.equal(getActivityReaction(9), 'Baru mulai!');
    assert.equal(getActivityReaction(10), 'Lumayan aktif!');
    assert.equal(getActivityReaction(29), 'Lumayan aktif!');
    assert.equal(getActivityReaction(30), 'Mantap!');
    assert.equal(getActivityReaction(59), 'Mantap!');
    assert.equal(getActivityReaction(60), 'Luar biasa!');
  });
});

describe('buildTopList', () => {
  it('ranks category, merchant and partner in order with API values', () => {
    const list = buildTopList(SAMPLE);
    assert.deepEqual(
      list.map((item) => [item.rank, item.typeLabel, item.label]),
      [
        [1, 'Kategori', 'Makanan & Minuman'],
        [2, 'Merchant', 'Kopi Kenangan'],
        [3, 'Partner transfer', 'Siti Rahmawati'],
      ]
    );
    assert.equal(list[0].detail, '38,5% pengeluaran');
    assert.equal(list[1].detail, '7× transaksi');
    assert.equal(list[2].detail, '5× transfer');
  });
});

describe('buildWrappedShareLines', () => {
  it('hides every Rupiah amount, partner and merchant name when hideSensitive is true', () => {
    const text = buildWrappedShareLines(SAMPLE, true).join('\n');
    assert.ok(!text.includes('Rp'), 'must not contain a Rupiah amount');
    assert.ok(!text.includes('Siti'), 'must not contain the partner name');
    assert.ok(!text.includes('Kopi Kenangan'), 'must not contain the merchant name');
    assert.ok(text.includes('Penjaga Dompet'));
    assert.ok(text.includes('42 transaksi di 18 hari aktif'));
  });

  it('includes amounts and merchant when hideSensitive is false', () => {
    const text = buildWrappedShareLines(SAMPLE, false).join('\n');
    assert.ok(text.includes('Rp1.250.000'));
    assert.ok(text.includes('Kopi Kenangan (7x)'));
    assert.ok(text.includes('Rp35.000'));
  });
});

describe('easeOutCubic', () => {
  it('is clamped and monotonic', () => {
    assert.equal(easeOutCubic(-1), 0);
    assert.equal(easeOutCubic(0), 0);
    assert.equal(easeOutCubic(1), 1);
    assert.equal(easeOutCubic(2), 1);
    assert.ok(easeOutCubic(0.25) < easeOutCubic(0.5));
    assert.ok(easeOutCubic(0.5) < easeOutCubic(0.75));
  });
});

const SLIDE_KEYS = ['intro', 'activity', 'category', 'peak', 'partner', 'top', 'rpg', 'share'];

describe('buildShareCardContent', () => {
  it('hides every Rupiah amount, partner and merchant name on every slide when hidden', () => {
    for (const key of SLIDE_KEYS) {
      const text = flattenShareCardText(buildShareCardContent(key, SAMPLE, true));
      assert.ok(!/Rp/.test(text), `${key} leaks Rupiah: ${text}`);
      assert.ok(!text.includes('Siti'), `${key} leaks partner: ${text}`);
      assert.ok(!text.includes('Kopi Kenangan'), `${key} leaks merchant: ${text}`);
    }
  });

  it('shows amounts, merchant and partner when not hidden', () => {
    const category = flattenShareCardText(buildShareCardContent('category', SAMPLE, false));
    assert.ok(category.includes('Rp1.250.000'));
    assert.ok(category.includes('Kopi Kenangan'));

    const partner = buildShareCardContent('partner', SAMPLE, false);
    assert.equal(partner.title, 'Siti Rahmawati');
    assert.ok(flattenShareCardText(partner).includes('Rp900.000'));

    const rpg = flattenShareCardText(buildShareCardContent('rpg', SAMPLE, false));
    assert.ok(rpg.includes('Rp35.000'));

    const top = buildShareCardContent('top', SAMPLE, false);
    assert.deepEqual(
      top.list.map((item) => item.label),
      ['Makanan & Minuman', 'Kopi Kenangan', 'Siti Rahmawati']
    );
  });

  it('copies numbers straight from the data', () => {
    assert.equal(buildShareCardContent('activity', SAMPLE, true).hero, '42');
    assert.equal(buildShareCardContent('category', SAMPLE, true).hero, '38,5%');
    assert.equal(buildShareCardContent('peak', SAMPLE, true).hero, '44,0%');
    assert.equal(buildShareCardContent('partner', SAMPLE, true).hero, '5×');
    assert.equal(buildShareCardContent('rpg', SAMPLE, true).hero, 'Lv.4');
    assert.ok(
      flattenShareCardText(buildShareCardContent('rpg', SAMPLE, true)).includes('Badge terbuka 5/12')
    );
  });

  it('uses placeholders instead of names in hidden mode', () => {
    assert.equal(buildShareCardContent('partner', SAMPLE, true).title, 'Partner rahasia');
    const top = buildShareCardContent('top', SAMPLE, true);
    assert.deepEqual(
      top.list.map((item) => item.label),
      ['Makanan & Minuman', 'Disembunyikan', 'Disembunyikan']
    );
  });

  it('builds the summary card as 4 unranked stats', () => {
    const hidden = buildShareCardContent('share', SAMPLE, true);
    assert.equal(hidden.hero, 'Penjaga Dompet');
    assert.equal(hidden.kicker, 'Lv.4');
    assert.equal(hidden.list, undefined);
    assert.deepEqual(hidden.stats, [
      { value: '42', label: 'transaksi' },
      { value: '5/12', label: 'badge terbuka' },
      { value: '18.00 - 21.00 WIB', label: 'jam andalan' },
      { value: 'Makanan & Minuman', label: 'kategori #1, 38,5%' },
    ]);

    const shown = buildShareCardContent('share', SAMPLE, false);
    assert.equal(shown.stats[3].label, 'kategori #1, Rp1.250.000');
  });
});
