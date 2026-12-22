import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_HISTORY_FILTER, useUiStore } from '../../store/uiStore.ts';

describe('uiStore.resetUserScopedState', () => {
  it("forgets the previous user's selections on logout", () => {
    const store = useUiStore.getState();
    store.setSelectedInsightAccountIds(['acc_1', 'acc_2']);
    store.setTransactionHistoryFilter({ ...DEFAULT_HISTORY_FILTER, sourceIds: ['acc_1'] });
    store.setSelectedVoucherId('vch_1');
    store.markWrappedViewed();
    store.dismissProfileHint();
    store.toggleBalanceHidden();
    store.setBiometricOfferPending(true);

    useUiStore.getState().resetUserScopedState();
    const after = useUiStore.getState();

    assert.deepEqual(after.selectedInsightAccountIds, []);
    assert.deepEqual(after.transactionHistoryFilter.sourceIds, []);
    assert.equal(after.transactionHistoryFilter.monthKey, after.selectedInsightPeriod);
    assert.equal(after.selectedVoucherId, null);
    assert.equal(after.hasViewedWrapped, false);
    assert.equal(after.hasSeenProfileHint, false);
    assert.equal(after.isBalanceHidden, true);
    assert.equal(after.activeDashboardTab, 'transaksi');
    assert.equal(after.isBiometricOfferPending, false);
  });
});
