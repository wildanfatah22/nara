import { useCallback, useState } from 'react';

/**
 * Spinner state for `RefreshControl`. Tracks only the user's pull, so background refetches
 * (focus, invalidation) never show the spinner.
 */
export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }, [refresh]);

  return { refreshing, onRefresh };
}
