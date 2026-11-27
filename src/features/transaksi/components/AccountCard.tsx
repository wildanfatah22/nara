import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Copy, Eye, EyeOff } from 'lucide-react-native';
import type { AccountItem } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatIDRMasked } from '@/utils/formatters';

interface AccountCardProps {
  account: AccountItem;
  width?: number;
}

export function AccountCard({ account, width = 276 }: AccountCardProps) {
  const isBalanceHidden = useUiStore((s) => s.isBalanceHidden);
  const toggleBalanceHidden = useUiStore((s) => s.toggleBalanceHidden);
  const showToast = useUiStore((s) => s.showToast);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(account.accountNumber);
    showToast('Nomor rekening berhasil disalin');
  };

  return (
    <View style={[styles.card, { width }]}>
      {/* Geometric diagonal corner accents matching wondr.mp4 */}
      <View style={styles.patternCircleLarge} />
      <View style={styles.patternCircleSmall} />

      <View style={styles.topRow}>
        <Text style={styles.productName} numberOfLines={1}>
          {account.productName}
        </Text>
        {account.isPrimary ? (
          <View style={styles.primaryBadge}>
            <Text style={styles.primaryBadgeText}>Utama</Text>
          </View>
        ) : null}
      </View>

      <Pressable
        onPress={() => void handleCopy()}
        style={({ pressed }) => [styles.accountNoRow, pressed && styles.pressed]}
      >
        <Text style={styles.accountNo}>{account.accountNumber}</Text>
        <Copy size={14} color={colors.textPrimary} />
      </Pressable>

      <View style={styles.balanceSection}>
        <Text style={styles.balanceLabel}>Saldo efektif</Text>
        <View style={styles.balanceRow}>
          <Text style={styles.balanceValue}>
            {isBalanceHidden ? formatIDRMasked() : formatIDR(account.effectiveBalance)}
          </Text>
          <Pressable
            onPress={toggleBalanceHidden}
            hitSlop={8}
            style={({ pressed }) => [styles.eyeBtn, pressed && styles.pressed]}
            accessibilityLabel={isBalanceHidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
          >
            {isBalanceHidden ? (
              <EyeOff size={18} color={colors.textPrimary} />
            ) : (
              <Eye size={18} color={colors.textPrimary} />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brandOrange,
    borderRadius: radius.lg,
    padding: spacing.lg,
    overflow: 'hidden',
    justifyContent: 'space-between',
    minHeight: 148,
  },
  patternCircleLarge: {
    position: 'absolute',
    right: -32,
    bottom: -42,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.brandOrangeDark,
    opacity: 0.75,
  },
  patternCircleSmall: {
    position: 'absolute',
    right: 36,
    top: -34,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FF833D',
    opacity: 0.45,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  productName: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
  primaryBadge: {
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  primaryBadgeText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  accountNoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
  },
  accountNo: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  balanceSection: {
    marginTop: spacing.lg,
    gap: 2,
  },
  balanceLabel: {
    ...typography.caption,
    color: colors.textPrimary,
    opacity: 0.85,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  balanceValue: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  eyeBtn: {
    padding: 2,
  },
  pressed: {
    opacity: 0.7,
  },
});
