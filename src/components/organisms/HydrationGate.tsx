import React, { type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography } from '@/theme';

/**
 * Holds the navigator until the persisted session is read back from SecureStore (~50-150 ms),
 * so a restored user never sees PreLogin flash before Dashboard (Sesi 4, hasHydrated).
 */
export function HydrationGate({ children }: { children: ReactNode }) {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  if (hasHydrated) return children;

  return (
    <View style={styles.screen} accessibilityLabel="Memeriksa sesi kamu">
      <ActivityIndicator size="large" color={colors.brandOrange} />
      <Text style={styles.label}>Memeriksa sesi kamu...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
