import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getFollowUpChipsForIntent,
  getWibGreeting,
  getWibHour,
  resolveCompanionSummary,
  resolveDashboardNudge,
  resolveRpgPropByLevel,
} from '@/features/assistant/utils/naraCompanionHelpers';

const BASE_PROFILE = {
  level: 3,
  xp: 320,
  nextLevelXp: 500,
  streakDays: 6,
  pinnedBadgeIds: [],
  financialClass: {
    code: 'THE_STRATEGIST',
    title: 'The Strategist',
    description: 'Seimbang',
  },
};

function makeQuest(id, status, claimable = status === 'COMPLETED') {
  return {
    id,
    categoryCode: 'FOOD_BEVERAGE',
    title: `Quest ${id}`,
    description: 'Desc',
    targetLimit: 300000,
    currentSpend: 100000,
    remainingDays: 5,
    rewardBadgeTitle: 'Badge',
    rewardVoucherTitle: 'Voucher',
    rewardDiscountAmount: 10000,
    status,
    claimable,
  };
}

describe('naraCompanionHelpers', () => {
  it('computes WIB hour and greeting buckets accurately', () => {
    // 01:00 UTC == 08:00 WIB -> Selamat pagi
    const morningUtc = new Date('2026-12-03T01:00:00Z');
    assert.equal(getWibHour(morningUtc), 8);
    assert.equal(getWibGreeting(morningUtc), 'Selamat pagi');

    // 06:00 UTC == 13:00 WIB -> Selamat siang
    assert.equal(getWibGreeting(new Date('2026-12-03T06:00:00Z')), 'Selamat siang');

    // 09:00 UTC == 16:00 WIB -> Selamat sore
    assert.equal(getWibGreeting(new Date('2026-12-03T09:00:00Z')), 'Selamat sore');

    // 14:00 UTC == 21:00 WIB -> Selamat malam
    assert.equal(getWibGreeting(new Date('2026-12-03T14:00:00Z')), 'Selamat malam');
  });

  it('prioritizes completed quests > offered quests > active quests > WIB voice nudge', () => {
    const withCompleted = resolveDashboardNudge({
      wallet: {
        profile: BASE_PROFILE,
        quests: [makeQuest('1', 'OFFERED'), makeQuest('2', 'COMPLETED')],
        badges: [],
        vouchers: [],
      },
    });
    assert.equal(withCompleted.action, 'REWARDS');
    assert.equal(withCompleted.hasAttentionDot, true);
    assert.match(withCompleted.text, /1 quest siap diklaim/);

    const withOffered = resolveDashboardNudge({
      wallet: {
        profile: BASE_PROFILE,
        quests: [makeQuest('1', 'OFFERED'), makeQuest('2', 'ACTIVE')],
        badges: [],
        vouchers: [],
      },
    });
    assert.equal(withOffered.action, 'REWARDS');
    assert.equal(withOffered.hasAttentionDot, true);
    assert.match(withOffered.text, /misi baru/);

    const withActiveOnly = resolveDashboardNudge({
      wallet: {
        profile: BASE_PROFILE,
        quests: [makeQuest('1', 'ACTIVE')],
        badges: [],
        vouchers: [],
      },
    });
    assert.equal(withActiveOnly.action, 'REWARDS');
    assert.equal(withActiveOnly.hasAttentionDot, false);

    const fallbackVoice = resolveDashboardNudge({
      now: new Date('2026-12-03T09:00:00Z'), // 16:00 WIB
    });
    assert.equal(fallbackVoice.action, 'VOICE');
    assert.equal(fallbackVoice.hasAttentionDot, false);
    assert.match(fallbackVoice.text, /Selamat sore/);
  });

  it('treats a spend-cap quest whose period ended as ready to claim, and ignores expired quests', () => {
    const readySpendCap = resolveDashboardNudge({
      wallet: {
        profile: BASE_PROFILE,
        quests: [makeQuest('1', 'ACTIVE', true)],
        badges: [],
        vouchers: [],
      },
    });
    assert.match(readySpendCap.text, /1 quest siap diklaim/);

    const onlyExpired = resolveDashboardNudge({
      now: new Date('2026-12-03T09:00:00Z'),
      wallet: {
        profile: BASE_PROFILE,
        quests: [makeQuest('1', 'EXPIRED')],
        badges: [],
        vouchers: [],
      },
    });
    assert.equal(onlyExpired.action, 'VOICE');

    const summary = resolveCompanionSummary({
      wallet: {
        profile: BASE_PROFILE,
        quests: [makeQuest('1', 'ACTIVE', true), makeQuest('2', 'ACTIVE'), makeQuest('3', 'EXPIRED')],
        badges: [],
        vouchers: [],
      },
    });
    assert.equal(summary.activeQuestCount, 1);
  });

  it('maps RPG level progression to NARA props deterministically', () => {
    assert.equal(resolveRpgPropByLevel(undefined), 'coin');
    assert.equal(resolveRpgPropByLevel(1), 'coin');
    assert.equal(resolveRpgPropByLevel(2), 'coin');
    assert.equal(resolveRpgPropByLevel(3), 'chart');
    assert.equal(resolveRpgPropByLevel(4), 'chart');
    assert.equal(resolveRpgPropByLevel(5), 'shield');
    assert.equal(resolveRpgPropByLevel(9), 'shield');
  });

  it('builds companion summary with completed quest celebration or RPG status', () => {
    const celebrate = resolveCompanionSummary({
      displayName: 'Nara',
      now: new Date('2026-12-03T01:00:00Z'),
      wallet: {
        profile: BASE_PROFILE,
        quests: [makeQuest('1', 'COMPLETED')],
        badges: [],
        vouchers: [],
      },
    });
    assert.equal(celebrate.greeting, 'Selamat pagi, Nara!');
    assert.equal(celebrate.mood, 'excited');
    assert.equal(celebrate.pose, 'celebrating');
    assert.equal(celebrate.headline, '1 misi selesai. Klaim XP-mu sekarang.');

    const normal = resolveCompanionSummary({
      displayName: 'Nara',
      now: new Date('2026-12-03T01:00:00Z'),
      wallet: {
        profile: BASE_PROFILE,
        quests: [makeQuest('1', 'ACTIVE')],
        badges: [],
        vouchers: [],
      },
    });
    assert.equal(normal.prop, 'chart'); // level 3
    assert.equal(normal.headline, '180 XP lagi, kamu naik ke Lv.4.');
    assert.equal(normal.streakDays, 6);
    assert.equal(normal.activeQuestCount, 1);
    assert.ok(!normal.headline.includes('·'));

    const levelReady = resolveCompanionSummary({
      displayName: 'Nara',
      wallet: {
        profile: { ...BASE_PROFILE, xp: 500 },
        quests: [],
        badges: [],
        vouchers: [],
      },
    });
    assert.equal(levelReady.headline, 'Kamu siap naik ke Lv.4!');
    assert.equal(levelReady.activeQuestCount, 0);

    const empty = resolveCompanionSummary({ displayName: 'Nara' });
    assert.equal(empty.streakDays, null);
    assert.equal(empty.headline, 'Mau transfer, top-up, atau cek pengeluaran? Bilang aja.');
  });

  it('returns contextual follow-up chips for supported assistant intents', () => {
    assert.equal(getFollowUpChipsForIntent('MUTATION_QUERY').length, 4);
    assert.ok(getFollowUpChipsForIntent('SPENDING_ANOMALY').some((chip) => chip.target === 'REWARDS'));
    assert.equal(getFollowUpChipsForIntent('DISAMBIGUATION').length, 0);
  });

  it('fills help chips with the user\'s own recipient and e-wallet, never invented names', () => {
    const withSuggestions = getFollowUpChipsForIntent('GENERAL_HELP', {
      transferPrompts: ['Transfer ke Budi 200rb'],
      topupPrompt: 'Isi OVO 100rb',
    });
    assert.deepEqual(
      withSuggestions.map((chip) => chip.prompt),
      [
        'Transfer ke Budi 200rb',
        'Isi OVO 100rb',
        'Apa saja fitur NARA?',
        'Cek progres quest aku',
        'Menu',
      ]
    );

    const noContacts = getFollowUpChipsForIntent('OUT_OF_SCOPE', {
      transferPrompts: [],
      topupPrompt: null,
    });
    assert.deepEqual(noContacts.map((chip) => chip.id), ['fu_faq_nara', 'fu_quest', 'fu_menu']);
  });

  it('always leaves a next step: the menu chip, except under the full menu list', () => {
    const suggestions = { transferPrompts: ['Transfer ke Budi 200rb'], topupPrompt: null };
    const oneMenu = { kind: 'NAVIGATION', shortcuts: [{ id: 'CREDIT_CARD', label: 'Kartu Kredit' }] };
    assert.deepEqual(
      getFollowUpChipsForIntent('NAVIGATION', suggestions, oneMenu).map((chip) => chip.id),
      ['fu_trf', 'fu_faq_bifast', 'fu_menu']
    );

    const fullList = {
      kind: 'NAVIGATION',
      shortcuts: ['A', 'B', 'C', 'D'].map((id) => ({ id, label: id })),
    };
    assert.deepEqual(
      getFollowUpChipsForIntent('NAVIGATION', suggestions, fullList).map((chip) => chip.id),
      ['fu_trf', 'fu_quest']
    );

    // A failed-request notice has no intent; it still offers the menu.
    assert.deepEqual(getFollowUpChipsForIntent(undefined).map((chip) => chip.id), ['fu_menu']);
  });
});
