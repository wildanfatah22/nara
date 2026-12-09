import React, { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NaraMascot, WondrLogo } from '@/components';
import { colors, radius, spacing } from '@/theme';
import type { ShareCardContent } from '../../../utils/wrappedPresentation';
import { WrappedAuraBackground } from '../WrappedAuraBackground';
import { WRAPPED_BG, WRAPPED_TEXT_SUB, type WrappedSlideTheme } from '../wrappedTheme';
import { ShareStatGrid } from './WrappedSummaryPoster';

/** Story card size in dp (9:16). Captured at 1080×1920 px. */
export const STORY_CARD_WIDTH = 360;
export const STORY_CARD_HEIGHT = 640;

/** Native view instance of the card, used as the capture target. */
export type StoryCardElement = React.ComponentRef<typeof View>;

interface WrappedStoryCardProps {
  content: ShareCardContent;
  theme: WrappedSlideTheme;
  periodLabel: string;
}

/**
 * Static 9:16 story card used both as the sheet preview and as the capture source.
 * No animation, so every capture looks the same.
 */
export const WrappedStoryCard = forwardRef<StoryCardElement, WrappedStoryCardProps>(function WrappedStoryCard(
  { content, theme, periodLabel },
  ref
) {
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <WrappedAuraBackground
        aura={theme.aura}
        variant={theme.auraVariant}
        placement={theme.auraPlacement}
        isActive={false}
      />

      <View style={styles.header}>
        <WondrLogo variant="white" size="sm" />
        <View style={[styles.periodPill, { backgroundColor: theme.accent }]}>
          <Text style={styles.periodText} numberOfLines={1}>
            WRAPPED · {periodLabel.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={[styles.kicker, { color: theme.accent }]} numberOfLines={1}>
          {content.kicker.toUpperCase()}
        </Text>
        <Text style={styles.title} numberOfLines={2}>
          {content.title}
        </Text>

        <Text
          style={[
            content.heroKind === 'number' ? styles.heroNumber : styles.heroText,
            { color: theme.accent },
          ]}
          numberOfLines={content.heroKind === 'number' ? 1 : 2}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
        >
          {content.hero}
        </Text>
        {content.heroCaption ? <Text style={styles.heroCaption}>{content.heroCaption}</Text> : null}

        {content.list && content.list.length > 0 ? (
          <View style={styles.list}>
            {content.list.map((item) => (
              <View key={item.rank} style={styles.listRow}>
                <Text style={[styles.listRank, { color: theme.accent }]}>{item.rank}</Text>
                <View style={styles.listTextWrap}>
                  <Text style={styles.listLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text style={styles.listDetail} numberOfLines={1}>
                    {item.detail}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {content.stats && content.stats.length > 0 ? (
          <View style={styles.stats}>
            <ShareStatGrid
              stats={content.stats}
              valueColor={theme.accent}
              labelColor={colors.bgPrimary}
            />
          </View>
        ) : null}

        {content.lines.map((line) => (
          <Text key={line} style={styles.line} numberOfLines={2}>
            {line}
          </Text>
        ))}
      </View>

      <View style={styles.footer}>
        <NaraMascot variant="head" mood="happy" size={36} backdrop="ivory" />
        <View style={styles.footerTextWrap}>
          <Text style={styles.footerTitle}>Sahabat Wondr</Text>
          <Text style={styles.footerSub}>wondr by BNI</Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: STORY_CARD_WIDTH,
    height: STORY_CARD_HEIGHT,
    backgroundColor: WRAPPED_BG,
    overflow: 'hidden',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  periodPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
    flexShrink: 1,
  },
  periodText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: colors.textPrimary,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
  },
  kicker: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
    letterSpacing: -0.6,
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  heroNumber: {
    fontSize: 92,
    lineHeight: 100,
    fontWeight: '900',
    letterSpacing: -4,
    textAlign: 'center',
  },
  heroText: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '900',
    letterSpacing: -1.5,
    textAlign: 'center',
  },
  heroCaption: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.bgPrimary,
    marginTop: -spacing.xs,
  },
  list: {
    width: '100%',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  listRank: {
    width: 22,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  listTextWrap: {
    flex: 1,
    gap: 1,
  },
  listLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.bgPrimary,
  },
  listDetail: {
    fontSize: 11,
    color: WRAPPED_TEXT_SUB,
  },
  stats: {
    width: '100%',
    marginTop: spacing.md,
  },
  line: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'center',
    color: WRAPPED_TEXT_SUB,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  footerTextWrap: {
    gap: 1,
  },
  footerTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.bgPrimary,
  },
  footerSub: {
    fontSize: 11,
    color: WRAPPED_TEXT_SUB,
  },
});
