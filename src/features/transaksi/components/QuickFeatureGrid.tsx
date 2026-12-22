import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Earth,
  LayoutGrid,
  ReceiptText,
  Send,
  ShoppingBag,
  WalletMinimal,
} from 'lucide-react-native';
import { RemoteImage } from '@/features/content/components/RemoteImage';
import { useRemoteMenuIcons } from '@/features/content/hooks/useRemoteMenuIcons';
import { mergeMenuIcons } from '@/features/content/utils/remoteContent';
import { colors, spacing, typography } from '@/theme';

interface QuickFeatureItem {
  key: string;
  label: string;
  tileColor: string;
  icon: React.ReactNode;
  outlined?: boolean;
}

const ICON_SIZE = 26;
const ICON_COLOR = colors.textPrimary;
const ICON_STROKE = 2.2;

const tapCashTextStyle = {
  color: colors.bgPrimary,
  fontSize: 12,
  fontWeight: '800',
  fontStyle: 'italic',
  letterSpacing: -0.4,
} as const;

/** Small "VA" card glyph (no matching lucide icon). */
export function VirtualAccountGlyph() {
  return (
    <View style={styles.vaGlyph}>
      <Text style={styles.vaText}>VA</Text>
      <Text style={styles.vaPlus}>+</Text>
    </View>
  );
}

const FEATURES: readonly QuickFeatureItem[] = [
  {
    key: 'Transfer',
    label: 'Transfer',
    tileColor: colors.brandTeal,
    icon: <Send size={ICON_SIZE} color={ICON_COLOR} strokeWidth={ICON_STROKE} />,
  },
  {
    key: 'TapCash',
    label: 'TapCash',
    tileColor: colors.brandOrangeBright,
    icon: <Text style={tapCashTextStyle}>TapCash</Text>,
  },
  {
    key: 'Bayar & Beli',
    label: 'Bayar & Beli',
    tileColor: colors.brandPeriwinkle,
    icon: <ReceiptText size={ICON_SIZE} color={ICON_COLOR} strokeWidth={ICON_STROKE} />,
  },
  {
    key: 'E-Wallet',
    label: 'E-Wallet',
    tileColor: colors.brandTeal,
    icon: <WalletMinimal size={ICON_SIZE} color={ICON_COLOR} strokeWidth={ICON_STROKE} />,
  },
  {
    key: 'Virtual Account',
    label: 'Virtual Account',
    tileColor: colors.brandTeal,
    icon: <VirtualAccountGlyph />,
  },
  {
    key: 'Transfer Luar Negeri',
    label: 'Transfer Luar Negeri',
    tileColor: colors.brandTeal,
    icon: <Earth size={ICON_SIZE} color={ICON_COLOR} strokeWidth={ICON_STROKE} />,
  },
  {
    key: 'Lifestyle',
    label: 'Lifestyle',
    tileColor: colors.brandLavender,
    icon: <ShoppingBag size={ICON_SIZE} color={ICON_COLOR} strokeWidth={ICON_STROKE} />,
  },
  {
    key: 'Lihat Semua',
    label: 'Lihat Semua',
    tileColor: colors.bgPrimary,
    outlined: true,
    icon: <LayoutGrid size={ICON_SIZE} color={ICON_COLOR} strokeWidth={ICON_STROKE} />,
  },
] as const;

interface QuickFeatureGridProps {
  onSelectFeature: (featureKey: string) => void;
}

export function QuickFeatureGrid({ onSelectFeature }: QuickFeatureGridProps) {
  const overrides = useRemoteMenuIcons();
  const features = useMemo(() => mergeMenuIcons(FEATURES, overrides), [overrides]);

  return (
    <View style={styles.grid}>
      {features.map((item) => (
        <Pressable
          key={item.key}
          onPress={() => onSelectFeature(item.key)}
          style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={item.label}
        >
          <View
            style={[
              styles.tile,
              { backgroundColor: item.tileColor },
              item.outlined && styles.tileOutlined,
            ]}
          >
            <RemoteImage uri={item.iconUrl} style={styles.remoteIcon} fallback={item.icon} />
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
    paddingHorizontal: 2,
    gap: spacing.sm,
  },
  remoteIcon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
  },
  tile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileOutlined: {
    borderWidth: 1.5,
    borderColor: colors.borderLight,
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 18,
  },
  vaGlyph: {
    width: 28,
    height: 22,
    borderWidth: 2.2,
    borderColor: ICON_COLOR,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaText: {
    fontSize: 9,
    fontWeight: '900',
    color: ICON_COLOR,
    letterSpacing: -0.3,
  },
  vaPlus: {
    position: 'absolute',
    top: -10,
    right: -7,
    fontSize: 13,
    fontWeight: '900',
    color: ICON_COLOR,
  },
  pressed: {
    opacity: 0.72,
  },
});
