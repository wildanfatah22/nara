import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { EwalletSummaryItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

interface TopUpSectionProps {
  ewallets: EwalletSummaryItem[];
  onPressProvider: (item: EwalletSummaryItem) => void;
}

export function TopUpSection({ ewallets, onPressProvider }: TopUpSectionProps) {
  return (
    <View style={styles.row}>
      {ewallets.map((item) => {
        const isGopay = item.providerCode === 'GOPAY';
        return (
          <Pressable
            key={item.providerCode}
            onPress={() => onPressProvider(item)}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.badge,
                { backgroundColor: isGopay ? colors.tileBlue : colors.tilePink },
              ]}
            >
              <Text style={styles.badgeText}>{item.providerName}</Text>
            </View>

            {item.isLinked && item.balance !== null ? (
              <View style={styles.linkedWrap}>
                <Text style={styles.providerTitle}>{item.providerName}</Text>
                <Text style={styles.subLabel}>Saldo</Text>
                <Text style={styles.balanceText}>{formatIDR(item.balance)}</Text>
              </View>
            ) : (
              <View style={styles.unlinkedWrap}>
                <Text style={styles.unlinkedCopy}>
                  Top-up {item.providerName} kamu di sini!
                </Text>
                <View style={styles.connectPill}>
                  <Text style={styles.connectText}>Sambungin</Text>
                </View>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  card: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    justifyContent: 'space-between',
    minHeight: 132,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  badgeText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  linkedWrap: {
    gap: 2,
  },
  providerTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  subLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  balanceText: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  unlinkedWrap: {
    gap: spacing.sm,
  },
  unlinkedCopy: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  connectPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandTeal,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  connectText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
