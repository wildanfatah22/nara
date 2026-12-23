import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { httpClient } from '@/services/api/client';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/utils/queryClient';

/** What the persist middleware last wrote to SecureStore under the Sesi 4 store name. */
async function persistedSession(): Promise<string | null> {
  return SecureStore.getItemAsync('wondr_auth_session');
}

// In-memory Keystore/Keychain, so the test can check the tokens are really gone.
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
    setItemAsync: jest.fn(async (key: string, value: string) => void store.set(key, value)),
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    deleteItemAsync: jest.fn(async (key: string) => void store.delete(key)),
  };
});
const mockLogout = jest.fn<() => Promise<void>>();
jest.mock('@/services', () => ({ apiService: { logout: () => mockLogout() } }));
jest.mock('@/widget/widgetStore', () => ({ clearWidgetSnapshot: jest.fn(async () => {}) }));

const SESSION = {
  accessToken: 'access-abc',
  refreshToken: 'refresh-xyz',
  user: { id: 'usr_01', name: 'Nara Demo' },
} as unknown as Parameters<ReturnType<typeof useAuthStore.getState>['setSession']>[0];

describe('authStore logout', () => {
  beforeEach(() => {
    mockLogout.mockReset();
  });

  it('keeps the tokens in useAuthStore, persisted only to SecureStore (Sesi 4), never AsyncStorage', async () => {
    await useAuthStore.getState().setSession(SESSION);

    expect(useAuthStore.getState()).toMatchObject({ accessToken: 'access-abc', refreshToken: 'refresh-xyz' });
    await waitFor(async () => expect(await persistedSession()).toContain('access-abc'));
    expect(await persistedSession()).toContain('refresh-xyz');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'wondr_auth_session',
      expect.any(String),
      expect.objectContaining({ keychainAccessible: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY' })
    );
    const asyncValues = await AsyncStorage.multiGet(await AsyncStorage.getAllKeys());
    expect(JSON.stringify(asyncValues)).not.toContain('access-abc');

    await useAuthStore.getState().clearLocalSession();
  });

  it('sends the Bearer token straight from useAuthStore', async () => {
    await useAuthStore.getState().setSession(SESSION);
    let authorization: unknown;
    await httpClient.get('/accounts', {
      adapter: async (config) => {
        authorization = config.headers.Authorization;
        return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
      },
    });
    expect(authorization).toBe('Bearer access-abc');
    await useAuthStore.getState().clearLocalSession();
  });

  it('revokes the session, deletes the tokens from SecureStore and clears the query cache', async () => {
    await useAuthStore.getState().setSession(SESSION);
    queryClient.setQueryData(['accounts'], [{ id: 'acc_01' }]);
    const clear = jest.spyOn(queryClient, 'clear');

    await useAuthStore.getState().logout();

    expect(mockLogout).toHaveBeenCalledTimes(1);
    // Keys from older builds are cleaned up too.
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('wondr_access_token');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('wondr_refresh_token');
    expect(useAuthStore.getState()).toMatchObject({ accessToken: null, refreshToken: null });
    await waitFor(async () => expect(await persistedSession()).not.toContain('access-abc'));
    expect(clear).toHaveBeenCalled();
    expect(queryClient.getQueryData(['accounts'])).toBeUndefined();
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, user: null });
  });

  it('still clears the phone when the logout call fails (offline)', async () => {
    await useAuthStore.getState().setSession(SESSION);
    mockLogout.mockRejectedValueOnce(new Error('Network Error'));

    await useAuthStore.getState().logout();

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('does not call the backend when nobody is logged in', async () => {
    await useAuthStore.getState().logout();
    expect(mockLogout).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
