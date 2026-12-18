import { MutationCache, QueryClient } from '@tanstack/react-query';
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

export const queryClient = new QueryClient({
  mutationCache,
  defaultOptions: {
    queries: {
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
