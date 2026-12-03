import { QueryClient } from '@tanstack/react-query';
import { shouldRetryQuery } from './queryRetry';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      retry: shouldRetryQuery,
    },
  },
});
