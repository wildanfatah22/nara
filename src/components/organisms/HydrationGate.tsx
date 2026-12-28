import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { BrandedLoader } from '@/components/atoms/BrandedLoader';
import { useAuthStore } from '@/store/authStore';
import { colors } from '@/theme';

/**
 * Holds the navigator until the persisted session is read back from SecureStore (~50-150 ms),
 * so a restored user never sees PreLogin flash before Dashboard (Sesi 4, hasHydrated).
 */
export function HydrationGate({ children }: { children: ReactNode }) {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  if (hasHydrated) return children;

  return (
    <View style={styles.screen} accessibilityLabel="Memeriksa sesi kamu">
      <BrandedLoader visible variant="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
});
