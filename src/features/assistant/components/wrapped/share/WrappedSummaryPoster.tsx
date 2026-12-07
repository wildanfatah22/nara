import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NaraMascot } from '@/components';
import { colors, radius, spacing } from '@/theme';
import type { ShareCardContent, ShareCardStat } from '../../../utils/wrappedPresentation';

const INK = colors.surfaceDark;
const POSTER_RADIUS = 28;
const NARA_STICKER_SIZE = 56;
/** NARA straddles the bottom edge: half outside, half inside the bottom padding. */
const NARA_STICKER_OVERHANG = NARA_STICKER_SIZE / 2;

interface ShareStatGridProps {
  stats: ShareCardStat[];
  valueColor: string;
  labelColor: string;
}

/** Two-column grid of big values with small sentence-case labels (no ranking, no dividers). */
export function ShareStatGrid({ stats, valueColor, labelColor }: ShareStatGridProps) {
  return (
    <View style={styles.grid}>
      {stats.map((stat) => (
        <View key={stat.label} style={styles.gridCell}>
          <Text
            style={[styles.statValue, { color: valueColor }]}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {stat.value}
          </Text>
          <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={2}>
            {stat.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

interface WrappedSummaryPosterProps {
  /** Summary content from `buildShareCardContent('share', …)`. */
  content: ShareCardContent;
  periodLabel: string;
}

/** Last-slide poster: a flat orange block, the class title set huge, and four stats. */
export function WrappedSummaryPoster({ content, periodLabel }: WrappedSummaryPosterProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.poster}>
        <View style={styles.topRow}>
          <Text style={styles.brand}>wondr Wrapped</Text>
          <View style={styles.periodSticker}>
            <Text style={styles.periodText}>{periodLabel}</Text>
          </View>
        </View>

        <View style={styles.heroBlock}>
          <Text style={styles.hero} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6}>
            {content.hero}
          </Text>
          <Text style={styles.level}>{content.kicker}</Text>
        </View>

        {content.stats ? (
          <ShareStatGrid stats={content.stats} valueColor={colors.bgPrimary} labelColor={INK} />
        ) : null}
      </View>

      <View style={styles.naraSticker} pointerEvents="none">
        <NaraMascot variant="head" mood="happy" size={NARA_STICKER_SIZE} backdrop="ivory" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingBottom: NARA_STICKER_OVERHANG,
  },
  poster: {
    width: '100%',
    borderRadius: POSTER_RADIUS,
    backgroundColor: colors.brandOrange,
    paddingHorizontal: spacing.lg + 4,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  brand: {
    fontSize: 15,
    fontWeight: '900',
    color: INK,
  },
  periodSticker: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.brandLime,
    transform: [{ rotate: '4deg' }],
  },
  periodText: {
    fontSize: 12,
    fontWeight: '800',
    color: INK,
  },
  heroBlock: {
    gap: 2,
  },
  hero: {
    fontSize: 40,
    lineHeight: 42,
    fontWeight: '900',
    letterSpacing: -1.5,
    color: colors.bgPrimary,
  },
  level: {
    fontSize: 18,
    fontWeight: '800',
    color: INK,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
  },
  gridCell: {
    width: '50%',
    paddingRight: spacing.sm,
    gap: 2,
  },
  statValue: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  naraSticker: {
    position: 'absolute',
    right: spacing.xl,
    bottom: 0,
    transform: [{ rotate: '-8deg' }],
  },
});
