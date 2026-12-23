import { describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_HISTORY_FILTER, useUiStore } from '@/store/uiStore';

// Moved from node:test: uiStore now persists through AsyncStorage, which only loads under Jest.
describe('uiStore', () => {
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

    expect(after.selectedInsightAccountIds).toEqual([]);
    expect(after.transactionHistoryFilter.sourceIds).toEqual([]);
    expect(after.transactionHistoryFilter.monthKey).toBe(after.selectedInsightPeriod);
    expect(after.selectedVoucherId).toBeNull();
    expect(after.hasViewedWrapped).toBe(false);
    expect(after.hasSeenProfileHint).toBe(false);
    expect(after.isBalanceHidden).toBe(true);
    expect(after.activeDashboardTab).toBe('transaksi');
    expect(after.isBiometricOfferPending).toBe(false);
  });

  it('persists only the hint flags, never balance masks or selections', async () => {
    useUiStore.getState().dismissProfileHint();
    useUiStore.getState().setSelectedVoucherId('vch_1');

    const saved = JSON.parse((await AsyncStorage.getItem('wondr_ui_prefs')) ?? '{}');
    expect(saved.state).toEqual({
      hasSeenProfileHint: true,
      hasDismissedDockNudge: false,
      hasViewedWrapped: false,
    });
  });
});
