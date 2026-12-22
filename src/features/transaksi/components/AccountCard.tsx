import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Eye, EyeOff } from 'lucide-react-native';
import type { AccountItem } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatIDRMasked } from '@/utils/formatters';

export const ACCOUNT_CARD_HEIGHT = 156;

interface AccountCardProps {
  account: AccountItem;
  width?: number;
}

export function AccountCard({ account, width = 276 }: AccountCardProps) {
  const isBalanceHidden = useUiStore((s) => s.isBalanceHidden);
  const toggleBalanceHidden = useUiStore((s) => s.toggleBalanceHidden);
  const showToast = useUiStore((s) => s.showToast);

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(account.accountNumber);
      showToast('Nomor rekening berhasil disalin');
    } catch {
      showToast('Nomor rekening belum bisa disalin.', 'error');
    }
  };

  return (
    <View style={[styles.card, { width }]}>
      {/* Lighter orange arc on the right side of the card */}
      <View style={styles.arc} />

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
        accessibilityRole="button"
        accessibilityHint="Ketuk untuk menyalin nomor rekening"
      >
        <Text style={styles.accountNo}>{account.accountNumber}</Text>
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
              <Eye size={20} color={colors.textPrimary} />
            ) : (
              <EyeOff size={20} color={colors.textPrimary} />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brandOrangeBright,
    borderRadius: radius.md,
    padding: spacing.lg,
    overflow: 'hidden',
    justifyContent: 'space-between',
    minHeight: ACCOUNT_CARD_HEIGHT,
  },
  arc: {
    position: 'absolute',
    right: -184,
    top: -205,
    width: 310,
    height: 310,
    borderRadius: 155,
    backgroundColor: colors.brandOrangeSoft,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  productName: {
    ...typography.body,
    color: colors.textPrimary,
    textTransform: 'uppercase',
    flex: 1,
  },
  primaryBadge: {
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  primaryBadgeText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  accountNoRow: {
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
  },
  accountNo: {
    ...typography.h1,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  balanceSection: {
    marginTop: spacing.md,
    gap: 2,
  },
  balanceLabel: {
    ...typography.body,
    color: colors.textPrimary,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  balanceValue: {
    ...typography.h1,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  eyeBtn: {
    padding: 2,
  },
  pressed: {
    opacity: 0.7,
  },
});
