import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import type { EwalletSummaryItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { providerAccent } from '@/features/ewallet/utils/providerAccent';

/** Beranda shows at most this many; the E-Wallet menu lists every provider. */
export const HOME_EWALLET_LIMIT = 5;
const CARD_WIDTH = 156;

/** Linked wallets first, so a connected one is never pushed past the limit by a new provider. */
export function pickHomeEwallets(ewallets: EwalletSummaryItem[]): EwalletSummaryItem[] {
  const linked = ewallets.filter((w) => w.isLinked);
  const unlinked = ewallets.filter((w) => !w.isLinked);
  return [...linked, ...unlinked].slice(0, HOME_EWALLET_LIMIT);
}

interface TopUpSectionProps {
  ewallets: EwalletSummaryItem[];
  onPressProvider: (item: EwalletSummaryItem) => void;
  /** Long-press on a linked wallet: offer to disconnect it. */
  onLongPressLinked?: (item: EwalletSummaryItem) => void;
}

export function TopUpSection({ ewallets, onPressProvider, onLongPressLinked }: TopUpSectionProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.row}
    >
      {pickHomeEwallets(ewallets).map((item) => {
        const accent = providerAccent(item.providerCode);
        const isLinked = item.isLinked && item.balance !== null;

        if (isLinked) {
          return (
            <Pressable
              key={item.providerCode}
              onPress={() => onPressProvider(item)}
              onLongPress={onLongPressLinked ? () => onLongPressLinked(item) : undefined}
              style={({ pressed }) => [styles.linkedCard, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Top-up ${item.providerName}`}
              accessibilityHint={onLongPressLinked ? 'Tekan lama untuk putuskan sambungan' : undefined}
            >
              <View style={styles.linkedTop}>
                <View style={[styles.logoCircle, { backgroundColor: accent }]}>
                  <Wallet size={24} color={colors.bgPrimary} strokeWidth={2.4} />
                </View>
              </View>
              <View style={styles.linkedBottom}>
                <Text style={styles.providerTitle}>{item.providerName}</Text>
                <Text style={styles.subLabel}>Saldo:</Text>
                <Text style={styles.balanceText} numberOfLines={1} adjustsFontSizeToFit>
                  {formatIDR(item.balance ?? 0)}
                </Text>
              </View>
            </Pressable>
          );
        }

        return (
          <Pressable
            key={item.providerCode}
            onPress={() => onPressProvider(item)}
            style={({ pressed }) => [styles.unlinkedCard, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Sambungkan ${item.providerName}`}
          >
            <View style={[styles.logoCircle, { backgroundColor: accent }]}>
              <Text style={styles.logoText} numberOfLines={2}>
                {item.providerName}
              </Text>
            </View>
            <Text style={styles.unlinkedCopy}>
              Top-up <Text style={styles.unlinkedCopyBold}>{item.providerName}</Text> kamu di
              sini!
            </Text>
            <View style={styles.connectPill}>
              <Text style={styles.connectText}>Sambungin</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: {
    marginHorizontal: -spacing.lg,
  },
  row: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  linkedCard: {
    width: CARD_WIDTH,
    borderRadius: radius.md,
    overflow: 'hidden',
    minHeight: 150,
  },
  linkedTop: {
    backgroundColor: colors.tealMint,
    padding: spacing.md,
    paddingBottom: spacing.lg,
  },
  linkedBottom: {
    flex: 1,
    backgroundColor: colors.tealMintLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: 2,
  },
  logoCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: colors.bgPrimary,
    fontSize: 11,
    lineHeight: 12,
    fontWeight: '900',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  providerTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  subLabel: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  balanceText: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  unlinkedCard: {
    width: CARD_WIDTH,
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.promoArtTeal,
    padding: spacing.md,
    gap: spacing.sm,
    justifyContent: 'space-between',
    minHeight: 150,
  },
  unlinkedCopy: {
    ...typography.body,
    color: colors.textPrimary,
  },
  unlinkedCopyBold: {
    fontWeight: '700',
  },
  connectPill: {
    alignItems: 'center',
    backgroundColor: colors.brandTeal,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  connectText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.82,
  },
});
