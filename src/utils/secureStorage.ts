import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

const ACCESS_TOKEN_KEY = 'wondr_access_token';
const REFRESH_TOKEN_KEY = 'wondr_refresh_token';
/**
 * v3: the token sits behind a Keystore/Keychain key that only a fingerprint/face unlocks, so the
 * read itself is the biometric prompt. Read it once per login, never just to check existence
 * (each read opens a dialog); `BIOMETRIC_FLAG_KEY` answers "is it set up?" without a prompt.
 */
const BIOMETRIC_TOKEN_KEY = 'wondr_biometric_token_v3';
const BIOMETRIC_FLAG_KEY = 'wondr_biometric_enrolled';
/** v1 (auth-bound, read too often) and v2 (not auth-bound). Only ever deleted; deleting never prompts. */
const LEGACY_BIOMETRIC_TOKEN_KEYS = ['wondr_biometric_token', 'wondr_biometric_token_v2'];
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

function biometricOptions(prompt: string): SecureStore.SecureStoreOptions {
  return {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    requireAuthentication: true,
    authenticationPrompt: prompt,
  };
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
  /** No prompt: whether biometric login was activated on this device. */
  hasBiometricToken: async () => (await getItem(BIOMETRIC_FLAG_KEY)) === '1',
  /** Android opens the biometric dialog for this write; rejects when the user cancels. */
  saveBiometricToken: async (token: string, prompt: string) => {
    if (Platform.OS === 'web') return;
    await SecureStore.setItemAsync(BIOMETRIC_TOKEN_KEY, token, biometricOptions(prompt));
    await setItem(BIOMETRIC_FLAG_KEY, '1');
  },
  /**
   * Opens the biometric dialog. Rejects when the user cancels or the sensor locks out; resolves
   * null when the OS dropped the key (a fingerprint was added or removed since activation).
   */
  readBiometricToken: (prompt: string): Promise<string | null> => {
    if (Platform.OS === 'web') return Promise.resolve(null);
    return SecureStore.getItemAsync(BIOMETRIC_TOKEN_KEY, biometricOptions(prompt));
  },
  /** Forget biometric login on this device; the next password login offers it again. */
  clearBiometricToken: async () => {
    await Promise.all([deleteItem(BIOMETRIC_TOKEN_KEY), deleteItem(BIOMETRIC_FLAG_KEY)]);
  },
  dropLegacyBiometricToken: async () => {
    await Promise.all(LEGACY_BIOMETRIC_TOKEN_KEYS.map(deleteItem));
  },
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

const lastWritten = new Map<string, string>();

/**
 * Zustand `persist` adapter on SecureStore, named as in Sesi 4 (encrypted, never AsyncStorage).
 * `persist` writes on every `set`; identical values are skipped so activity pings cost nothing.
 */
export const expoSecureAdapter: StateStorage = {
  getItem: async (name) => {
    const value = await getItem(name);
    if (value !== null) lastWritten.set(name, value);
    return value;
  },
  setItem: async (name, value) => {
    if (lastWritten.get(name) === value) return;
    lastWritten.set(name, value);
    await setItem(name, value);
  },
  removeItem: async (name) => {
    lastWritten.delete(name);
    await deleteItem(name);
  },
};
