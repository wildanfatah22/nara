import { ENV } from '@/config/env';
import { realApiService } from './api/endpoints';
import type { WondrApiService } from './api/types';
import { mockApiService } from './mock/mockAdapter';

/**
 * Single API entrypoint used across all hooks & screens.
 * Switch EXPO_PUBLIC_USE_MOCK_API=false in .env when connecting to the real backend.
 */
export const apiService: WondrApiService = ENV.USE_MOCK_API ? mockApiService : realApiService;
