import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NaraMascot } from '@/components';
import { useWondrWrapped } from '@/features/assistant/hooks/useWondrWrapped';
import { WRAPPED_BG } from '@/features/assistant/components/wrapped/wrappedTheme';
import { colors, radius, spacing } from '@/theme';

const NARA_SIZE = 128;

interface WrappedHomeBannerProps {
  onPress: () => void;
}

/**
 * Home entry to wondr Wrapped, styled like the story itself (dark stage, lime numbers) so it
 * reads as "your recap", not another promo. Numbers come from the backend's Wrapped data.
 */
export function WrappedHomeBanner({ onPress }: WrappedHomeBannerProps) {
  // Always shown: while loading or if the numbers fail to load, it falls back to generic copy.
  const { data } = useWondrWrapped();

  const headline = data
    ? `${data.totalTransactionsCount} transaksi dalam ${data.activeDaysCount} hari.`
    : 'Kilas balik bulananmu sudah siap.';
  const period = data ? `wondr Wrapped ${data.periodLabel}` : 'wondr Wrapped';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${period}. ${headline} Buka Wrapped`}
    >
      <View style={styles.aura} pointerEvents="none">
        <View style={[styles.glow, styles.glowOrange]} />
        <View style={[styles.glow, styles.glowPink]} />
      </View>

      {/* Full width: at this height the aura is still clear of the text. */}
      <Text style={styles.period} numberOfLines={1}>
        {period}
      </Text>
      <View style={styles.textCol}>
        <Text style={styles.headline} numberOfLines={3}>
          {headline}
        </Text>
        <Text style={styles.sub}>Lihat ke mana saja uangmu pergi bulan ini.</Text>
        <View style={styles.cta}>
          <Text style={styles.ctaText}>Buka Wrapped</Text>
        </View>
      </View>

      <View style={styles.naraSlot} pointerEvents="none">
        <NaraMascot
          variant="full"
          mood="excited"
          pose="celebrating"
          size={NARA_SIZE}
          accessibilityLabel="NARA merayakan Wrapped bulan ini"
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: WRAPPED_BG,
    borderRadius: 28,
    padding: spacing.lg + 2,
    overflow: 'hidden',
    minHeight: NARA_SIZE + spacing.lg * 2,
  },
  pressed: {
    opacity: 0.9,
  },
  aura: {
    position: 'absolute',
    right: -40,
    top: -30,
    width: 220,
    height: 220,
  },
  glow: {
    position: 'absolute',
    borderRadius: 999,
  },
  glowOrange: {
    width: 156,
    height: 156,
    right: 30,
    top: 62,
    backgroundColor: colors.brandOrangeBright,
  },
  glowPink: {
    width: 84,
    height: 84,
    right: 18,
    top: 22,
    backgroundColor: colors.brandPink,
  },
  textCol: {
    paddingRight: NARA_SIZE - spacing.lg,
    alignItems: 'flex-start',
    gap: spacing.xs + 2,
  },
  period: {
    marginBottom: spacing.xs + 2,
    fontSize: 13,
    fontWeight: '700',
    color: colors.brandLime,
  },
  headline: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: colors.bgPrimary,
  },
  sub: {
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255, 255, 255, 0.72)',
  },
  cta: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.surfaceDark,
  },
  naraSlot: {
    position: 'absolute',
    right: -spacing.xs,
    bottom: spacing.sm,
  },
});
