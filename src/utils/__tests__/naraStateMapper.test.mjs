import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getNaraReactionForScreen,
  mapAssistantPayloadToNara,
} from '@/features/assistant/utils/naraStateMapper';

describe('mapAssistantPayloadToNara', () => {
  it('prioritizes thinking and voice recording states', () => {
    const thinking = mapAssistantPayloadToNara(null, { isThinking: true });
    assert.equal(thinking.mood, 'thinking');

    const listening = mapAssistantPayloadToNara(null, { isVoiceRecording: true });
    assert.equal(listening.mood, 'curious');
  });

  it('uses safe money moods (confident/concerned) for transfer and topup intents', () => {
    const normalTransfer = mapAssistantPayloadToNara({
      kind: 'TRANSFER_INTENT',
      amount: 100000,
      adminFee: 2500,
      isExtremeAmount: false,
      inquiry: {},
      sourceAccount: {},
    });
    assert.equal(normalTransfer.mood, 'confident');
    assert.equal(normalTransfer.pose, 'pointing');

    const extremeTransfer = mapAssistantPayloadToNara({
      kind: 'TRANSFER_INTENT',
      amount: 11000000,
      adminFee: 2500,
      isExtremeAmount: true,
      extremeWarningText: 'Nominal besar',
      inquiry: {},
      sourceAccount: {},
    });
    assert.equal(extremeTransfer.mood, 'concerned');

    const topup = mapAssistantPayloadToNara({
      kind: 'TOPUP_BILL_INTENT',
      amount: 100000,
      inquiryToken: 'tok_1',
      option: {},
      sourceAccount: {},
    });
    assert.equal(topup.mood, 'confident');
    assert.equal(topup.prop, 'card');
  });

  it('maps disambiguation, errors, insights, and gamification intents cleanly', () => {
    assert.equal(
      mapAssistantPayloadToNara({
        kind: 'DISAMBIGUATION',
        queryName: 'Andi',
        amount: 500000,
        candidates: [],
      }).mood,
      'curious'
    );
    assert.equal(
      mapAssistantPayloadToNara({ kind: 'NOT_FOUND', queryName: 'X' }).mood,
      'concerned'
    );
    assert.equal(
      mapAssistantPayloadToNara({
        kind: 'INSUFFICIENT_BALANCE',
        requiredAmount: 500000,
        availableBalance: 100000,
        currentSource: {},
        alternativeSources: [],
      }).mood,
      'concerned'
    );
    assert.equal(
      mapAssistantPayloadToNara({
        kind: 'SPENDING_ANOMALY',
        periodLabel: 'Nov',
        baselineLabel: '4 bln',
        totalCurrentExpense: 2000000,
        totalBaselineExpense: 1000000,
        overallIncreasePct: 100,
        anomalies: [],
        suggestedQuests: [],
      }).mood,
      'surprised'
    );
    assert.equal(
      mapAssistantPayloadToNara({
        kind: 'QUEST_PROGRESS',
        quests: [],
        unlockedBadgeCount: 1,
        availableVoucherCount: 1,
      }).mood,
      'encouraging'
    );
  });

  it('returns calm mood for OUT_OF_SCOPE and CLARIFICATION intents without payload', () => {
    const oos = mapAssistantPayloadToNara(null, { intentType: 'OUT_OF_SCOPE' });
    assert.equal(oos.mood, 'calm');
    assert.equal(oos.pose, 'standing');
    assert.equal(oos.captionHint, 'Topik di luar layanan perbankan NARA');

    const clarification = mapAssistantPayloadToNara(null, { intentType: 'CLARIFICATION' });
    assert.equal(clarification.mood, 'calm');
    assert.equal(clarification.pose, 'standing');
    assert.equal(clarification.captionHint, 'NARA siap bantu luruskan');
  });

  it('returns calm mood for privacy vault screen context', () => {
    const privacy = getNaraReactionForScreen('privacy_vault');
    assert.equal(privacy.mood, 'calm');
    assert.equal(privacy.prop, 'shield');
  });
});
