import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import { registerApiTokenProvider } from '@/services/api/client';
import type { AuthSessionData, UserProfile } from '@/services/api/types';
import { queryClient } from '@/utils/queryClient';
import { expoSecureAdapter, secureStorage } from '@/utils/secureStorage';
import { canRestoreSession } from '@/utils/sessionIdle';
import { clearWidgetSnapshot } from '@/widget/widgetStore';
import { clearAssistantChat } from './assistantChatStore';
import { useUiStore } from './uiStore';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  user: UserProfile | null;
  lastActivityAt: number;
  /** When the app last went to the background; persisted so a cold boot can tell how long ago. */
  leftAppAt: number | null;
  /** False until the persisted session is read back from SecureStore (see HydrationGate). */
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  setLeftAppAt: (at: number | null) => void;
  setSession: (session: AuthSessionData) => Promise<void>;
  clearLocalSession: () => Promise<void>;
  logout: () => Promise<void>;
  touchActivity: () => void;
}

// Same middleware stack as Sesi 4: persist(immer(...)) on an encrypted SecureStore adapter.
export const useAuthStore = create<AuthState>()(
  persist(
    immer((set, get) => ({
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      user: null,
      lastActivityAt: Date.now(),
      leftAppAt: null,
      hasHydrated: false,

      setHasHydrated: (value) => {
        set((s) => {
          s.hasHydrated = value;
        });
      },

      setLeftAppAt: (at) => {
        set((s) => {
          s.leftAppAt = at;
        });
      },

      setSession: async (session: AuthSessionData) => {
        // Every login starts with balances and portfolio masked.
        useUiStore.getState().resetPrivacyMasks();
        set((s) => {
          s.accessToken = session.accessToken;
          s.refreshToken = session.refreshToken;
          s.isAuthenticated = true;
          s.user = session.user;
          s.lastActivityAt = Date.now();
          s.leftAppAt = null;
        });
      },

      clearLocalSession: async () => {
        await secureStorage.dropLegacySessionTokens();
        queryClient.clear();
        clearAssistantChat();
        useUiStore.getState().resetUserScopedState();
        // The home-screen widget goes to its locked state: nobody is logged in any more.
        void clearWidgetSnapshot();
        set((s) => {
          s.accessToken = null;
          s.refreshToken = null;
          s.isAuthenticated = false;
          s.user = null;
          s.lastActivityAt = Date.now();
          s.leftAppAt = null;
        });
      },

      logout: async () => {
        if (get().isAuthenticated) {
          try {
            await apiService.logout();
          } catch {
            // Tear down the local session even if the logout call fails (offline, expired token).
          }
        }
        await get().clearLocalSession();
      },

      touchActivity: () => {
        set((s) => {
          s.lastActivityAt = Date.now();
        });
      },
    })),
    {
      name: 'wondr_auth_session',
      storage: createJSONStorage(() => expoSecureAdapter),
      // Sesi 4: only the tokens and a short user profile. Measured against nara-services the whole
      // payload is ~600 bytes, well inside SecureStore's ~2 KB limit.
      partialize: (s) => ({
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        isAuthenticated: s.isAuthenticated,
        user: s.user,
        leftAppAt: s.leftAppAt,
      }),
      onRehydrateStorage: () => () => {
        void finishColdBoot();
      },
    }
  )
);

/** Keeps a persisted session only within the idle window, then opens the HydrationGate. */
async function finishColdBoot(): Promise<void> {
  try {
    const { isAuthenticated, leftAppAt, refreshToken } = useAuthStore.getState();
    if (!isAuthenticated) return;
    const restorable =
      canRestoreSession(isAuthenticated, leftAppAt, Date.now(), ENV.SESSION_IDLE_TIMEOUT_MS) &&
      refreshToken !== null;
    if (restorable) {
      useUiStore.getState().resetPrivacyMasks();
      useAuthStore.setState({ leftAppAt: null, lastActivityAt: Date.now() });
    } else {
      await useAuthStore.getState().clearLocalSession();
    }
  } finally {
    useAuthStore.getState().setHasHydrated(true);
  }
}

registerApiTokenProvider({
  getAccessToken: async () => useAuthStore.getState().accessToken,
  getRefreshToken: async () => useAuthStore.getState().refreshToken,
  onTokensRefreshed: async (accessToken, refreshToken) => {
    useAuthStore.setState({ accessToken, refreshToken });
  },
  onUnauthorized: async () => {
    const wasLoggedIn = useAuthStore.getState().isAuthenticated;
    await useAuthStore.getState().clearLocalSession();
    // Without this the user just lands on PreLogin with no idea why.
    if (wasLoggedIn)
      useUiStore.getState().showToast('Sesi kamu berakhir. Silakan masuk lagi.', 'error');
  },
});
