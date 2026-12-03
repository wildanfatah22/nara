import { ApiClientError } from '@/services/api/types';

/**
 * Only retries transient network failures or 5xx server errors; avoids wasting calls on 4xx client/business errors.
 */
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
