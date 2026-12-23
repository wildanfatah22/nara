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

  // 1. Expo's bundle-origin helper (reads NativeSourceCode.getConstants().scriptURL, SDK 58+).
  try {
    const bundleOrigin = require('expo/internal/bundle-origin') as
      | { getBundleOrigin?: () => string | null; getBundleUrl?: () => string | null }
      | undefined;
    const originOrUrl = bundleOrigin?.getBundleOrigin?.() ?? bundleOrigin?.getBundleUrl?.();
    if (originOrUrl) return originOrUrl;
  } catch {
    // Not running under Expo/Metro (e.g. Node unit tests).
  }

  // 2. RN TurboModuleRegistry / SourceCode (Bridgeless New Architecture, RN 0.88+).
  try {
    const rn = require('react-native') as ReactNativeModuleLike | undefined;
    const turboUrl = rn?.TurboModuleRegistry?.get?.('SourceCode')?.getConstants?.()?.scriptURL;
    if (turboUrl) return turboUrl;

    const legacyConstUrl = rn?.NativeModules?.SourceCode?.getConstants?.()?.scriptURL;
    if (legacyConstUrl) return legacyConstUrl;

    const legacyPropUrl = rn?.NativeModules?.SourceCode?.scriptURL;
    if (legacyPropUrl) return legacyPropUrl;
  } catch {
    // Not running under React Native (e.g. Node unit tests).
  }

  // 3. Last resort: the Bridgeless global __turboModuleProxy.
  try {
    const proxy = (
      globalThis as {
        __turboModuleProxy?: (name: string) => { getConstants?: () => { scriptURL?: string } } | null;
      }
    ).__turboModuleProxy;
    const scriptUrl = proxy?.('SourceCode')?.getConstants?.()?.scriptURL;
    if (scriptUrl) return scriptUrl;
  } catch {
    // Proxy not available.
  }

  return undefined;
}

export function resolveRuntimeApiBaseUrl(): string {
  return resolveApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL, readMetroScriptUrl());
}

export const ENV = {
  API_BASE_URL: resolveRuntimeApiBaseUrl(),
  /**
   * Live backend by default; mock data only with EXPO_PUBLIC_USE_MOCK_API=true, so a missing .env
   * or an EAS build without the variable never silently ships mock data.
   */
  USE_MOCK_API: process.env.EXPO_PUBLIC_USE_MOCK_API === 'true',
  DEFAULT_LOGIN_IDENTIFIER:
    process.env.EXPO_PUBLIC_LOGIN_IDENTIFIER?.trim() || 'nara.demo@example.com',
  APP_VERSION: '1.6.2',
  SESSION_IDLE_TIMEOUT_MS: 5 * 60 * 1000,
} as const;
