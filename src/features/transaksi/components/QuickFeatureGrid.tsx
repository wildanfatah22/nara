import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowLeftRight,
  Compass,
  CreditCard,
  Globe,
  LayoutGrid,
  ReceiptText,
  ScanLine,
  Wallet,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';

interface QuickFeatureItem {
  key: string;
  label: string;
  tileColor: string;
  icon: React.ReactNode;
}

const FEATURES: readonly QuickFeatureItem[] = [
  {
    key: 'Transfer',
    label: 'Transfer',
    tileColor: colors.tileBlue,
    icon: <ArrowLeftRight size={22} color={colors.textPrimary} />,
  },
  {
    key: 'TapCash',
    label: 'TapCash',
    tileColor: colors.tileOrange,
    icon: <CreditCard size={22} color={colors.textPrimary} />,
  },
  {
    key: 'Bayar & Beli',
    label: 'Bayar & Beli',
    tileColor: colors.tilePink,
    icon: <ReceiptText size={22} color={colors.textPrimary} />,
  },
  {
    key: 'E-Wallet',
    label: 'E-Wallet',
    tileColor: colors.tileMint,
    icon: <Wallet size={22} color={colors.textPrimary} />,
  },
  {
    key: 'Virtual Account',
    label: 'Virtual Account',
    tileColor: colors.tileBlue,
    icon: <ScanLine size={22} color={colors.textPrimary} />,
  },
  {
    key: 'Transfer Luar Negeri',
    label: 'Transfer Luar Negeri',
    tileColor: colors.tileLime,
    icon: <Globe size={22} color={colors.textPrimary} />,
  },
  {
    key: 'Lifestyle',
    label: 'Lifestyle',
    tileColor: colors.tileLavender,
    icon: <Compass size={22} color={colors.textPrimary} />,
  },
  {
    key: 'Lihat Semua',
    label: 'Lihat Semua',
    tileColor: colors.tileGray,
    icon: <LayoutGrid size={22} color={colors.textPrimary} />,
  },
] as const;

interface QuickFeatureGridProps {
  onSelectFeature: (featureKey: string) => void;
}

export function QuickFeatureGrid({ onSelectFeature }: QuickFeatureGridProps) {
  return (
    <View style={styles.grid}>
      {FEATURES.map((item) => (
        <Pressable
          key={item.key}
          onPress={() => onSelectFeature(item.key)}
          style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
        >
          <View style={[styles.tile, { backgroundColor: item.tileColor }]}>
            {item.icon}
          </View>
          <Text style={styles.label} numberOfLines={2}>
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.lg,
  },
  cell: {
    width: '25%',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    gap: spacing.xs + 2,
  },
  tile: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.caption,
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 15,
  },
  pressed: {
    opacity: 0.72,
  },
});
