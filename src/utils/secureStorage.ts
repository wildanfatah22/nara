import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'wondr_access_token';
const REFRESH_TOKEN_KEY = 'wondr_refresh_token';
/**
 * v2: stored without `requireAuthentication`. The v1 key was auth-bound, so every read or write
 * opened its own OS fingerprint dialog on top of the LocalAuthentication prompt (3 dialogs per
 * login). LocalAuthentication is the only biometric gate now.
 */
const BIOMETRIC_TOKEN_KEY = 'wondr_biometric_token_v2';
/** Auth-bound v1 key. Never read it (reading prompts); only delete it. */
const LEGACY_BIOMETRIC_TOKEN_KEY = 'wondr_biometric_token';
const DEVICE_ID_KEY = 'wondr_device_id';
const LAST_IDENTIFIER_KEY = 'wondr_last_identifier';

// In-memory cache avoids repeated native Keychain/Keystore IPC on every HTTP request
let accessTokenCache: string | null | undefined;
let refreshTokenCache: string | null | undefined;
let deviceIdCache: string | null | undefined;
let lastIdentifierCache: string | null | undefined;

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore cleanup failures
  }
}

export const secureStorage = {
  setTokens: async (accessToken: string, refreshToken: string) => {
    accessTokenCache = accessToken;
    refreshTokenCache = refreshToken;
    await Promise.all([
      setItem(ACCESS_TOKEN_KEY, accessToken),
      setItem(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },
  getAccessToken: async () => {
    if (accessTokenCache !== undefined) {
      return accessTokenCache;
    }
    const stored = await getItem(ACCESS_TOKEN_KEY);
    accessTokenCache = stored;
    return stored;
  },
  getRefreshToken: async () => {
    if (refreshTokenCache !== undefined) {
      return refreshTokenCache;
    }
    const stored = await getItem(REFRESH_TOKEN_KEY);
    refreshTokenCache = stored;
    return stored;
  },
  clearTokens: async () => {
    accessTokenCache = null;
    refreshTokenCache = null;
    await Promise.all([deleteItem(ACCESS_TOKEN_KEY), deleteItem(REFRESH_TOKEN_KEY)]);
  },
  setBiometricToken: (token: string) => setItem(BIOMETRIC_TOKEN_KEY, token),
  getBiometricToken: () => getItem(BIOMETRIC_TOKEN_KEY),
  /** Forget the device's biometric enrollment (server rejected it); the next PIN login re-enrolls. */
  clearBiometricToken: () => deleteItem(BIOMETRIC_TOKEN_KEY),
  /** Deletes the auth-bound v1 token left by older builds. Deleting does not prompt. */
  dropLegacyBiometricToken: () => deleteItem(LEGACY_BIOMETRIC_TOKEN_KEY),
  getOrCreateDeviceId: async (): Promise<string> => {
    if (deviceIdCache) {
      return deviceIdCache;
    }
    if (Platform.OS === 'web') {
      deviceIdCache = 'wondr-web-device-001';
      return deviceIdCache;
    }
    const existing = await getItem(DEVICE_ID_KEY);
    if (existing) {
      deviceIdCache = existing;
      return existing;
    }
    const generated = `wondr-rn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await setItem(DEVICE_ID_KEY, generated);
    deviceIdCache = generated;
    return generated;
  },
  setLastIdentifier: async (identifier: string): Promise<void> => {
    lastIdentifierCache = identifier;
    await setItem(LAST_IDENTIFIER_KEY, identifier);
  },
  getLastIdentifier: async (): Promise<string | null> => {
    if (lastIdentifierCache !== undefined) {
      return lastIdentifierCache;
    }
    const stored = await getItem(LAST_IDENTIFIER_KEY);
    lastIdentifierCache = stored;
    return stored;
  },
};
