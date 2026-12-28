import React, { useEffect, useRef } from 'react';
import { AppState, StyleSheet, type AppStateStatus } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from '@/app/navigation/RootNavigator';
import {
  AppErrorBoundary,
  ComingSoonModal,
  OfflineBanner,
  PrivacyOverlay,
  TopToast,
} from '@/components';
import { ENV } from '@/config/env';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { queryClient } from '@/utils/queryClient';
import { shouldLogoutOnResume } from '@/utils/sessionIdle';

// React Native has no browser online events: without this, queries never pause while offline
// and never refetch when the signal comes back (refetchOnReconnect).
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false))
);

/** Own component so the app-switch flag re-renders only the cover, not the whole navigator. */
function AppPrivacyCover() {
  const isAppBackgrounded = useUiStore((s) => s.isAppBackgrounded);
  return <PrivacyOverlay visible={isAppBackgrounded} />;
}

export default function App() {
  const setIsAppBackgrounded = useUiStore((s) => s.setIsAppBackgrounded);
  const backgroundedAtRef = useRef<number | null>(null);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      // While the OS biometric prompt is up, ignore every non-active transition. iOS reports
      // `inactive`, but Android reports `background` (it has no `inactive`); showing the privacy
      // cover then steals focus and makes Android cancel the prompt.
      const { isBiometricPromptActive } = useUiStore.getState();
      if (isBiometricPromptActive && nextState !== 'active') {
        return;
      }

      const isInactiveOrBg = nextState === 'background' || nextState === 'inactive';
      setIsAppBackgrounded(isInactiveOrBg);
      // Refetch stale queries (balances, history) when the user comes back.
      focusManager.setFocused(nextState === 'active');

      if (isInactiveOrBg) {
        // iOS goes inactive → background; keep the first timestamp.
        backgroundedAtRef.current ??= Date.now();
        // Persisted, so a cold boot after the app is swiped away knows how long it was closed.
        useAuthStore.getState().setLeftAppAt(backgroundedAtRef.current);
        return;
      }

      if (nextState === 'active') {
        const backgroundedAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;
        useAuthStore.getState().setLeftAppAt(null);
        const { isAuthenticated, logout, touchActivity } = useAuthStore.getState();
        if (
          isAuthenticated &&
          shouldLogoutOnResume(backgroundedAt, Date.now(), ENV.SESSION_IDLE_TIMEOUT_MS)
        ) {
          void logout();
        } else {
          touchActivity();
        }
      }
    });

    return () => subscription.remove();
  }, [setIsAppBackgrounded]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <QueryClientProvider client={queryClient}>
            <StatusBar style="auto" />
            <AppErrorBoundary>
              <RootNavigator />
            </AppErrorBoundary>
            <ComingSoonModal />
            <OfflineBanner />
            <TopToast />
            <AppPrivacyCover />
          </QueryClientProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
