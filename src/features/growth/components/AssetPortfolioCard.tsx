import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Eye, EyeOff, Landmark } from 'lucide-react-native';
import type { GrowthPortfolio } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatIDRMasked, formatPercentage, formatSignedIDR } from '@/utils/formatters';

interface AssetPortfolioCardProps {
  portfolio: GrowthPortfolio;
  onPressCard: () => void;
}

export function AssetPortfolioCard({ portfolio, onPressCard }: AssetPortfolioCardProps) {
  const isPortfolioHidden = useUiStore((s) => s.isPortfolioHidden);
  const togglePortfolioHidden = useUiStore((s) => s.togglePortfolioHidden);

  const growthText = isPortfolioHidden
    ? formatIDRMasked()
    : `${formatSignedIDR(portfolio.growthAmount)} (${formatPercentage(
        portfolio.growthPercentage,
        2
      )})`;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Aset kamu</Text>
        <Pressable
          onPress={togglePortfolioHidden}
          hitSlop={8}
          style={({ pressed }) => [styles.toggleBtn, pressed && styles.pressed]}
        >
          {isPortfolioHidden ? (
            <Eye size={16} color={colors.brandOrangeDark} />
          ) : (
            <EyeOff size={16} color={colors.brandOrangeDark} />
          )}
          <Text style={styles.toggleText}>
            {isPortfolioHidden ? 'Tampilkan' : 'Sembunyikan'}
          </Text>
        </Pressable>
      </View>

      <Pressable
        onPress={onPressCard}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.left}>
          <Text style={styles.categoryName}>{portfolio.categoryName}</Text>
          <Text style={styles.subLabel}>Total Portofolio</Text>
          <Text style={styles.totalValue}>
            {isPortfolioHidden ? formatIDRMasked() : formatIDR(portfolio.totalValue)}
          </Text>
          <View style={styles.growthRow}>
            <Text style={styles.growthLabel}>Pengembangan </Text>
            <Text
              style={[
                styles.growthValue,
                isPortfolioHidden && styles.growthMasked,
              ]}
            >
              {growthText}
            </Text>
          </View>
        </View>

        <View style={styles.right}>
          <View style={styles.artBadge}>
            <Landmark size={26} color={colors.brandOrangeDark} />
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  toggleText: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.infoMint,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  left: {
    flex: 1,
    gap: 3,
  },
  categoryName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  subLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  totalValue: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  growthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    flexWrap: 'wrap',
  },
  growthLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  growthValue: {
    ...typography.captionMedium,
    color: colors.incomeGreen,
    fontWeight: '700',
  },
  growthMasked: {
    color: colors.textPrimary,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  artBadge: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
