import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { CloudOff } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';
import { PrimaryButton } from '../atoms/PrimaryButton';

interface QueryErrorStateProps {
  /** What failed to load, e.g. "riwayat transaksi". */
  subject: string;
  onRetry: () => void;
  isRetrying?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shown when a query fails, so a network or server error never looks like "no data".
 * Pair it with the query's `refetch`.
 */
export function QueryErrorState({
  subject,
  onRetry,
  isRetrying = false,
  style,
}: QueryErrorStateProps) {
  return (
    <View style={[styles.box, style]} accessibilityRole="alert">
      <CloudOff size={28} color={colors.textSecondary} />
      <Text style={styles.title}>Gagal memuat {subject}</Text>
      <Text style={styles.desc}>Cek koneksi internetmu, lalu coba lagi.</Text>
      <PrimaryButton
        label={isRetrying ? 'Memuat...' : 'Coba lagi'}
        onPress={onRetry}
        disabled={isRetrying}
        variant="secondary"
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.bgPrimary,
  },
  title: {
    marginTop: spacing.xs,
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  desc: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  button: {
    marginTop: spacing.sm,
    alignSelf: 'stretch',
  },
});
