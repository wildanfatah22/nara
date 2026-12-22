import { useCallback, useState } from 'react';
import { onlineManager } from '@tanstack/react-query';
import { useUiStore } from '@/store/uiStore';

/**
 * Spinner state for `RefreshControl`. Tracks only the user's pull, so background refetches
 * (focus, invalidation) never show the spinner.
 */
export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    // Offline, paused queries would keep the spinner up until the signal returns.
    if (!onlineManager.isOnline()) {
      useUiStore
        .getState()
        .showToast('Kamu sedang offline. Coba lagi setelah tersambung.', 'error');
      return;
    }
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }, [refresh]);

  return { refreshing, onRefresh };
}
