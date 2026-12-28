import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BarChart3,
  ChevronRight,
  Coins,
  PiggyBank,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react-native';
import type { GrowthProductItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';

interface ProductCatalogListProps {
  products: GrowthProductItem[];
  onPressProduct: (product: GrowthProductItem) => void;
}

function getProductVisual(code: string) {
  switch (code) {
    case 'LIFE_GOALS':
      return { bg: colors.tileLavender, icon: <PiggyBank size={24} color={colors.brandPurple} /> };
    case 'DEPOSITO':
      return { bg: colors.tileLime, icon: <TrendingUp size={24} color={colors.incomeGreen} /> };
    case 'REKSA_DANA':
      return { bg: colors.tileOrange, icon: <BarChart3 size={24} color={colors.brandOrangeDark} /> };
    case 'OBLIGASI_SUKUK':
      return { bg: colors.tileMint, icon: <ShieldCheck size={24} color={colors.brandTealPressed} /> };
    default:
      return { bg: colors.tileGold, icon: <Coins size={24} color={colors.warningAmber} /> };
  }
}

export function ProductCatalogList({ products, onPressProduct }: ProductCatalogListProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Tambah produk</Text>

      <View style={styles.list}>
        {products.map((item) => {
          const visual = getProductVisual(item.code);
          return (
            <Pressable
              key={item.code}
              onPress={() => onPressProduct(item)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.eyebrowPill}>
                <Text style={styles.eyebrowText}>{item.eyebrow}</Text>
              </View>

              <View style={styles.bodyRow}>
                <View style={styles.infoCol}>
                  <View style={styles.titleRow}>
                    <Text style={styles.title}>{item.name}</Text>
                    {item.badge ? (
                      <View style={styles.cashbackBadge}>
                        <Text style={styles.cashbackText}>{item.badge}</Text>
                      </View>
                    ) : null}
                    {item.partnerName ? (
                      <Text style={styles.partnerText}>{item.partnerName}</Text>
                    ) : null}
                  </View>
                  <Text style={styles.description}>{item.description}</Text>
                </View>

                <View style={styles.rightCluster}>
                  <View style={[styles.iconBox, { backgroundColor: visual.bg }]}>
                    {visual.icon}
                  </View>
                  <ChevronRight size={18} color={colors.textSecondary} />
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.sm,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.infoMint,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  eyebrowText: {
    ...typography.micro,
    color: colors.tealInk,
    fontWeight: '700',
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  cashbackBadge: {
    backgroundColor: colors.brandLime,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  cashbackText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  partnerText: {
    ...typography.captionMedium,
    color: colors.incomeGreen,
    fontWeight: '700',
  },
  description: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
});
