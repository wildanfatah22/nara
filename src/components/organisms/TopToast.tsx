import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, AlertCircle } from 'lucide-react-native';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';

export function TopToast() {
  const insets = useSafeAreaInsets();
  const toast = useUiStore((s) => s.toast);
  const hideToast = useUiStore((s) => s.hideToast);

  useEffect(() => {
    if (!toast.visible) return;
    const timer = setTimeout(() => {
      hideToast();
    }, 2500);
    return () => clearTimeout(timer);
  }, [toast.visible, toast.message, hideToast]);

  if (!toast.visible) return null;

  const isSuccess = toast.tone === 'success';

  return (
    <View
      pointerEvents="none"
      style={[styles.wrapper, { top: Math.max(insets.top, spacing.md) + spacing.xs }]}
    >
      <View
        style={[
          styles.banner,
          { backgroundColor: isSuccess ? colors.incomeGreen : colors.expenseCoral },
        ]}
      >
        {isSuccess ? (
          <CheckCircle2 size={18} color={colors.bgPrimary} />
        ) : (
          <AlertCircle size={18} color={colors.bgPrimary} />
        )}
        <Text style={styles.text} numberOfLines={2}>
          {toast.message}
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
    zIndex: 100,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  text: {
    ...typography.bodyBold,
    color: colors.bgPrimary,
    flex: 1,
  },
});
