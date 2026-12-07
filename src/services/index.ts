import { ENV } from '@/config/env';
import { realApiService } from './api/endpoints';
import type { WondrApiService } from './api/types';

type MockApiService = WondrApiService & { reset: () => Promise<void> };

/** Lazy-requires the mock DB & rule engine so real-API builds never load them. */
function loadMockApiService(): MockApiService {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('./mock/mockAdapter') as { mockApiService: MockApiService }).mockApiService;
}

/**
 * Single API entrypoint used across all hooks & screens.
 * Switch EXPO_PUBLIC_USE_MOCK_API=false in .env when connecting to the real backend.
 */
export const apiService: WondrApiService = ENV.USE_MOCK_API
  ? loadMockApiService()
  : realApiService;

/** Restores the mock demo data to its initial state. No-op against the real backend. */
export async function resetMockDemoData(): Promise<void> {
  if (!ENV.USE_MOCK_API) return;
  await loadMockApiService().reset();
}
