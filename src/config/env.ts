import { resolveApiBaseUrl } from '@/utils/apiBaseUrl';

declare const require:
  | ((id: string) => {
      NativeModules?: { SourceCode?: { scriptURL?: string } };
    })
  | undefined;

function readMetroScriptUrl(): string | undefined {
  if (typeof require !== 'function') {
    return undefined;
  }
  try {
    return require('react-native')?.NativeModules?.SourceCode?.scriptURL;
  } catch {
    return undefined;
  }
}

export const ENV = {
  API_BASE_URL: resolveApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL, readMetroScriptUrl()),
  /**
   * Default true until backend is ready. Set EXPO_PUBLIC_USE_MOCK_API=false to hit live API.
   */
  USE_MOCK_API: process.env.EXPO_PUBLIC_USE_MOCK_API !== 'false',
  DEFAULT_LOGIN_IDENTIFIER:
    process.env.EXPO_PUBLIC_LOGIN_IDENTIFIER?.trim() || 'nara.demo@example.com',
  APP_VERSION: '1.6.2',
  SESSION_IDLE_TIMEOUT_MS: 5 * 60 * 1000,
} as const;
