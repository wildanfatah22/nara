import { MutationCache, onlineManager, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiClientError } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { shouldRetryQuery } from './queryRetry';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Set when the caller renders the error itself, so no global toast is shown. */
      silentError?: boolean;
    };
  }
}

const GENERIC_MUTATION_ERROR = 'Aksi belum berhasil. Coba lagi sebentar lagi, ya.';

/** Every failed action shows a toast unless the mutation opts out with `meta.silentError`. */
const mutationCache = new MutationCache({
  onError: (error, _variables, _context, mutation) => {
    if (mutation.meta?.silentError) return;
    const message = error instanceof ApiClientError ? error.message : GENERIC_MUTATION_ERROR;
    useUiStore.getState().showToast(message, 'error');
  },
});

/**
 * A refetch that fails while old data is still on screen would otherwise go unnoticed. First
 * loads are left to each screen's error state; offline is covered by OfflineBanner.
 */
const queryCache = new QueryCache({
  onError: (error, query) => {
    if (query.state.data === undefined || !onlineManager.isOnline()) return;
    // Logout cleared the cache mid-request; authStore already told the user the session ended.
    if (queryCache.get(query.queryHash) !== query) return;
    const reason = error instanceof ApiClientError ? ` ${error.message}` : '';
    useUiStore.getState().showToast(`Data belum bisa diperbarui.${reason}`, 'error');
  },
});

export const queryClient = new QueryClient({
  queryCache,
  mutationCache,
  defaultOptions: {
    queries: {
      gcTime: 60 * 1000,
      staleTime: 30 * 1000,
      retry: shouldRetryQuery,
    },
    mutations: {
      // Offline, a mutation would otherwise be paused and sent once the signal returns:
      // a transfer must fail now (the user sees the error), never debit minutes later.
      networkMode: 'always',
    },
  },
});
