import { ApiClientError } from '@/services/api/types';

/** One retry, only for network failures and 5xx. A 4xx (client/business error) won't change on retry. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) {
    return false;
  }
  if (error instanceof ApiClientError) {
    if (error.code === 'NETWORK_ERROR' || error.status === 0) {
      return true;
    }
    return error.status >= 500;
  }
  return true;
}
