import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/utils/queryClient';
import { secureStorage } from '@/utils/secureStorage';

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

  it('revokes the session, deletes the tokens from SecureStore and clears the query cache', async () => {
    await useAuthStore.getState().setSession(SESSION);
    expect(await secureStorage.getAccessToken()).toBe('access-abc');
    queryClient.setQueryData(['accounts'], [{ id: 'acc_01' }]);
    const clear = jest.spyOn(queryClient, 'clear');

    await useAuthStore.getState().logout();

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('wondr_access_token');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('wondr_refresh_token');
    expect(await secureStorage.getAccessToken()).toBeNull();
    expect(clear).toHaveBeenCalled();
    expect(queryClient.getQueryData(['accounts'])).toBeUndefined();
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, user: null });
  });

  it('still clears the phone when the logout call fails (offline)', async () => {
    await useAuthStore.getState().setSession(SESSION);
    mockLogout.mockRejectedValueOnce(new Error('Network Error'));

    await useAuthStore.getState().logout();

    expect(await secureStorage.getAccessToken()).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('does not call the backend when nobody is logged in', async () => {
    await useAuthStore.getState().logout();
    expect(mockLogout).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
