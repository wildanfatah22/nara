import { Dimensions, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '@/theme';

export const WRAPPED_SCREEN_WIDTH = Dimensions.get('window').width;
export const WRAPPED_SCREEN_HEIGHT = Dimensions.get('window').height;
export const WRAPPED_SLIDE_DURATION_MS = 7000;
export const WRAPPED_BG = '#121214';

export const WRAPPED_SLIDE_KEYS = [
  'intro',
  'activity',
  'category',
  'peak',
  'partner',
  'top',
  'rpg',
  'share',
] as const;

export type WrappedSlideKey = (typeof WRAPPED_SLIDE_KEYS)[number];

export const WRAPPED_TOTAL_SLIDES = WRAPPED_SLIDE_KEYS.length;

export type AuraVariant = 'arcs' | 'swirl' | 'glow';
export type AuraPlacement = 'top' | 'bottom' | 'both';

export interface WrappedSlideTheme {
  accent: string;
  /** Two glow colors used by the animated aura. */
  aura: readonly [string, string];
  auraVariant: AuraVariant;
  auraPlacement: AuraPlacement;
}

export const WRAPPED_SLIDE_THEMES: Record<WrappedSlideKey, WrappedSlideTheme> = {
  intro: {
    accent: colors.brandLime,
    aura: [colors.brandOrangeBright, colors.brandPink],
    auraVariant: 'arcs',
    auraPlacement: 'both',
  },
  activity: {
    accent: colors.brandTeal,
    aura: [colors.brandTeal, colors.brandPeriwinkle],
    auraVariant: 'swirl',
    auraPlacement: 'bottom',
  },
  category: {
    accent: colors.brandOrangeSoft,
    aura: [colors.brandOrangeBright, colors.brandLime],
    auraVariant: 'glow',
    auraPlacement: 'both',
  },
  peak: {
    accent: colors.brandPeriwinkle,
    aura: [colors.brandPeriwinkle, colors.brandLavender],
    auraVariant: 'arcs',
    auraPlacement: 'bottom',
  },
  partner: {
    accent: colors.brandPink,
    aura: [colors.brandPink, colors.brandOrangeBright],
    auraVariant: 'swirl',
    auraPlacement: 'both',
  },
  top: {
    accent: colors.brandLime,
    aura: [colors.brandLime, colors.brandTeal],
    auraVariant: 'glow',
    auraPlacement: 'bottom',
  },
  rpg: {
    accent: colors.brandLavender,
    aura: [colors.brandLavender, colors.brandTeal],
    auraVariant: 'arcs',
    auraPlacement: 'both',
  },
  share: {
    accent: colors.brandTeal,
    aura: [colors.brandOrangeBright, colors.brandLime],
    auraVariant: 'swirl',
    auraPlacement: 'top',
  },
};

export const WRAPPED_TEXT_SUB = 'rgba(255, 255, 255, 0.72)';
export const WRAPPED_PROGRESS_BG = 'rgba(255, 255, 255, 0.22)';

/** Text styles shared by every slide (heavy, tight type like the reference stories). */
export const wrappedText = StyleSheet.create({
  question: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    letterSpacing: -0.6,
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  reaction: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  hugeNumber: {
    fontSize: 96,
    lineHeight: 104,
    fontWeight: '900',
    letterSpacing: -4,
    textAlign: 'center',
  },
  bigNumber: {
    fontSize: 72,
    lineHeight: 80,
    fontWeight: '900',
    letterSpacing: -3,
    textAlign: 'center',
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
    letterSpacing: -1,
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  label: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    textAlign: 'center',
    color: WRAPPED_TEXT_SUB,
  },
});

export const wrappedLayout = StyleSheet.create({
  slidePage: {
    width: WRAPPED_SCREEN_WIDTH,
    flex: 1,
    backgroundColor: WRAPPED_BG,
    overflow: 'hidden',
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl + 4,
    zIndex: 10,
  },
  column: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  answerBlock: {
    alignItems: 'center',
    gap: spacing.md,
    width: '100%',
  },
  leftTapEdge: {
    position: 'absolute',
    top: 110,
    bottom: 90,
    left: 0,
    width: 44,
    zIndex: 5,
  },
  rightTapEdge: {
    position: 'absolute',
    top: 110,
    bottom: 90,
    right: 0,
    width: 44,
    zIndex: 5,
  },
  glassCard: {
    width: '100%',
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    gap: 4,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  statCard: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    gap: 4,
  },
});

/** Styles for the non-story states (loading skeleton, privacy-locked) on the screen shell. */
export const wrappedShellStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: WRAPPED_BG,
  },
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  privacyLockWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  lockTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  lockDesc: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    color: WRAPPED_TEXT_SUB,
  },
  lockCta: {
    width: '100%',
  },
});
