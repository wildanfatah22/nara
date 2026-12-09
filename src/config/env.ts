import { resolveApiBaseUrl } from '@/utils/apiBaseUrl';

type ReactNativeModuleLike = {
  NativeModules?: {
    SourceCode?: {
      scriptURL?: string;
      getConstants?: () => { scriptURL?: string };
    };
  };
  TurboModuleRegistry?: {
    get?: (name: string) => { getConstants?: () => { scriptURL?: string } } | null;
  };
};

declare const require:
  | ((id: string) => unknown)
  | undefined;

export function readMetroScriptUrl(): string | undefined {
  if (typeof require !== 'function') {
    return undefined;
  }

  // 1. Expo official bundle origin helper (reads NativeSourceCode.getConstants().scriptURL in SDK 58+)
  try {
    const bundleOrigin = require('expo/internal/bundle-origin') as
      | { getBundleOrigin?: () => string | null; getBundleUrl?: () => string | null }
      | undefined;
    const originOrUrl = bundleOrigin?.getBundleOrigin?.() ?? bundleOrigin?.getBundleUrl?.();
    if (originOrUrl) return originOrUrl;
  } catch {
    // Ignore when running outside Expo/Metro (e.g. Node unit test runner)
  }

  // 2. React Native TurboModuleRegistry / SourceCode (Bridgeless New Architecture in RN 0.88+)
  try {
    const rn = require('react-native') as ReactNativeModuleLike | undefined;
    const turboUrl = rn?.TurboModuleRegistry?.get?.('SourceCode')?.getConstants?.()?.scriptURL;
    if (turboUrl) return turboUrl;

    const legacyConstUrl = rn?.NativeModules?.SourceCode?.getConstants?.()?.scriptURL;
    if (legacyConstUrl) return legacyConstUrl;

    const legacyPropUrl = rn?.NativeModules?.SourceCode?.scriptURL;
    if (legacyPropUrl) return legacyPropUrl;
  } catch {
    // Ignore when running outside React Native (e.g. Node unit test runner)
  }

  // 3. Direct Bridgeless global TurboModule proxy fallback
  try {
    const proxy = (
      globalThis as {
        __turboModuleProxy?: (name: string) => { getConstants?: () => { scriptURL?: string } } | null;
      }
    ).__turboModuleProxy;
    const scriptUrl = proxy?.('SourceCode')?.getConstants?.()?.scriptURL;
    if (scriptUrl) return scriptUrl;
  } catch {
    // Ignore if unavailable
  }

  return undefined;
}

export function resolveRuntimeApiBaseUrl(): string {
  return resolveApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL, readMetroScriptUrl());
}

export const ENV = {
  API_BASE_URL: resolveRuntimeApiBaseUrl(),
  /**
   * Default true until backend is ready. Set EXPO_PUBLIC_USE_MOCK_API=false to hit live API.
   */
  USE_MOCK_API: process.env.EXPO_PUBLIC_USE_MOCK_API !== 'false',
  DEFAULT_LOGIN_IDENTIFIER:
    process.env.EXPO_PUBLIC_LOGIN_IDENTIFIER?.trim() || 'nara.demo@example.com',
  APP_VERSION: '1.6.2',
  SESSION_IDLE_TIMEOUT_MS: 5 * 60 * 1000,
} as const;
