import { ENV } from '@/config/env';
import { realApiService } from './api/endpoints';
import type { WondrApiService } from './api/types';

function loadMockApiService(): WondrApiService {
  // Lazy-require mock DB & rule engine only when USE_MOCK_API is enabled
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('./mock/mockAdapter') as { mockApiService: WondrApiService }).mockApiService;
}

/**
 * Single API entrypoint used across all hooks & screens.
 * Switch EXPO_PUBLIC_USE_MOCK_API=false in .env when connecting to the real backend.
 */
export const apiService: WondrApiService = ENV.USE_MOCK_API
  ? loadMockApiService()
  : realApiService;
