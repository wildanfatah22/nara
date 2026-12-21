import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * App-wide offline strip. Uses the same rule as `onlineManager` in App.tsx (`isConnected === false`),
 * so it shows exactly while queries are paused.
 */
export function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const { isConnected } = useNetInfo();
  const isOffline = isConnected === false;
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    if (isOffline) {
      wasOfflineRef.current = true;
    } else if (wasOfflineRef.current && isConnected === true) {
      wasOfflineRef.current = false;
      useUiStore.getState().showToast('Kamu kembali online.', 'success');
    }
  }, [isOffline, isConnected]);

  if (!isOffline) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.wrapper, { top: Math.max(insets.top, spacing.md) + spacing.xs }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.banner}>
        <WifiOff size={16} color={colors.bgPrimary} />
        <Text style={styles.text}>
          Kamu sedang offline. Data yang tampil mungkin belum terbaru.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 90,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceDark,
    elevation: 4,
  },
  text: {
    ...typography.caption,
    color: colors.bgPrimary,
    flex: 1,
  },
});
