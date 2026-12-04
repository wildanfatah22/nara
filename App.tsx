import React, { useEffect } from 'react';
import { AppState, StyleSheet, type AppStateStatus } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from '@/app/navigation/RootNavigator';
import { AppErrorBoundary, ComingSoonModal, PrivacyOverlay, TopToast } from '@/components';
import { ENV } from '@/config/env';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { queryClient } from '@/utils/queryClient';

export default function App() {
  const setIsAppBackgrounded = useUiStore((s) => s.setIsAppBackgrounded);
  const isAppBackgrounded = useUiStore((s) => s.isAppBackgrounded);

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

      if (nextState === 'active') {
        const { isAuthenticated, lastActivityAt, logout, touchActivity } =
          useAuthStore.getState();
        if (isAuthenticated && Date.now() - lastActivityAt > ENV.SESSION_IDLE_TIMEOUT_MS) {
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
        <QueryClientProvider client={queryClient}>
          <StatusBar style="auto" />
          <AppErrorBoundary>
            <RootNavigator />
          </AppErrorBoundary>
          <ComingSoonModal />
          <TopToast />
          <PrivacyOverlay visible={isAppBackgrounded} />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
