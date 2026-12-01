import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'wondr_access_token';
const REFRESH_TOKEN_KEY = 'wondr_refresh_token';
const BIOMETRIC_TOKEN_KEY = 'wondr_biometric_token';

// In-memory cache avoids repeated native Keychain/Keystore IPC on every HTTP request
let accessTokenCache: string | null | undefined;
let refreshTokenCache: string | null | undefined;

async function setItem(key: string, value: string, requireAuth = false): Promise<void> {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    ...(requireAuth ? { requireAuthentication: true } : {}),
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
  setBiometricToken: (token: string) => setItem(BIOMETRIC_TOKEN_KEY, token, true),
  getBiometricToken: () => getItem(BIOMETRIC_TOKEN_KEY),
};
