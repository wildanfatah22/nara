import { create } from 'zustand';
import { apiService } from '@/services';
import { registerApiTokenProvider } from '@/services/api/client';
import type { AuthSessionData, UserProfile } from '@/services/api/types';
import { queryClient } from '@/utils/queryClient';
import { secureStorage } from '@/utils/secureStorage';
import { clearWidgetSnapshot } from '@/widget/widgetStore';
import { clearAssistantChat } from './assistantChatStore';
import { useUiStore } from './uiStore';

interface AuthState {
  isAuthenticated: boolean;
  user: UserProfile | null;
  lastActivityAt: number;
  setSession: (session: AuthSessionData) => Promise<void>;
  clearLocalSession: () => Promise<void>;
  logout: () => Promise<void>;
  touchActivity: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  user: null,
  lastActivityAt: Date.now(),

  setSession: async (session: AuthSessionData) => {
    await secureStorage.setTokens(session.accessToken, session.refreshToken);
    // Reset balance/portfolio visibility to masked on every new login session
    useUiStore.getState().resetPrivacyMasks();
    set({
      isAuthenticated: true,
      user: session.user,
      lastActivityAt: Date.now(),
    });
  },

  clearLocalSession: async () => {
    await secureStorage.clearTokens();
    queryClient.clear();
    clearAssistantChat();
    useUiStore.getState().resetUserScopedState();
    // The home-screen widget goes to its locked state: nobody is logged in any more.
    void clearWidgetSnapshot();
    set({
      isAuthenticated: false,
      user: null,
      lastActivityAt: Date.now(),
    });
  },

  logout: async () => {
    if (get().isAuthenticated) {
      try {
        await apiService.logout();
      } catch {
        // Proceed with local session teardown even if network/token fails
      }
    }
    await get().clearLocalSession();
  },

  touchActivity: () => {
    set({ lastActivityAt: Date.now() });
  },
}));

registerApiTokenProvider({
  getAccessToken: () => secureStorage.getAccessToken(),
  getRefreshToken: () => secureStorage.getRefreshToken(),
  onTokensRefreshed: (accessToken, refreshToken) =>
    secureStorage.setTokens(accessToken, refreshToken),
  onUnauthorized: () => useAuthStore.getState().clearLocalSession(),
});
