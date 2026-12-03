import { Dimensions, StyleSheet } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

export const WRAPPED_SCREEN_WIDTH = Dimensions.get('window').width;
export const WRAPPED_TOTAL_SLIDES = 6;
export const WRAPPED_SLIDE_DURATION_MS = 6000;
export const WRAPPED_SLIDE_IDS = [0, 1, 2, 3, 4, 5] as const;

export interface SlidePalette {
  bg: string;
  orbPrimary: string;
  orbSecondary: string;
  ribbon: string;
  watermark: string;
  text: string;
  sub: string;
  accent: string;
  progressBg: string;
}

export const WRAPPED_SLIDE_THEMES: readonly SlidePalette[] = [
  {
    bg: '#0E171D',
    orbPrimary: 'rgba(113, 212, 197, 0.24)',
    orbSecondary: 'rgba(217, 237, 81, 0.18)',
    ribbon: 'rgba(255, 107, 24, 0.16)',
    watermark: '2026',
    text: '#FFFFFF',
    sub: '#C7D5DE',
    accent: colors.brandLime,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#2A140B',
    orbPrimary: 'rgba(255, 107, 24, 0.34)',
    orbSecondary: 'rgba(245, 183, 49, 0.22)',
    ribbon: 'rgba(255, 225, 198, 0.10)',
    watermark: '#1',
    text: '#FFFFFF',
    sub: '#F3D7C8',
    accent: colors.brandOrange,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#0C2926',
    orbPrimary: 'rgba(113, 212, 197, 0.32)',
    orbSecondary: 'rgba(217, 237, 81, 0.16)',
    ribbon: 'rgba(230, 248, 245, 0.08)',
    watermark: 'WIB',
    text: '#FFFFFF',
    sub: '#BFECE5',
    accent: colors.brandTeal,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#1E1635',
    orbPrimary: 'rgba(143, 124, 232, 0.38)',
    orbSecondary: 'rgba(113, 212, 197, 0.2)',
    ribbon: 'rgba(228, 220, 255, 0.09)',
    watermark: 'DUO',
    text: '#FFFFFF',
    sub: '#D7CEF9',
    accent: colors.brandPurple,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#19260D',
    orbPrimary: 'rgba(217, 237, 81, 0.28)',
    orbSecondary: 'rgba(34, 181, 115, 0.28)',
    ribbon: 'rgba(231, 243, 181, 0.1)',
    watermark: 'RPG',
    text: '#FFFFFF',
    sub: '#D9E8BC',
    accent: colors.brandLime,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#141519',
    orbPrimary: 'rgba(113, 212, 197, 0.22)',
    orbSecondary: 'rgba(255, 107, 24, 0.20)',
    ribbon: 'rgba(217, 237, 81, 0.12)',
    watermark: 'wondr',
    text: '#FFFFFF',
    sub: '#D1D5DB',
    accent: colors.brandTeal,
    progressBg: 'rgba(255,255,255,0.22)',
  },
] as const;

export const wrappedStyles = StyleSheet.create({
  root: {
    flex: 1,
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
  slidePage: {
    width: WRAPPED_SCREEN_WIDTH,
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  orbTopRight: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -100,
    left: -90,
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  diagonalRibbon: {
    position: 'absolute',
    top: '28%',
    left: -60,
    right: -60,
    height: 150,
    transform: [{ rotate: '-14deg' }],
  },
  ringAccent: {
    position: 'absolute',
    bottom: 90,
    right: -45,
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 2,
    opacity: 0.45,
  },
  watermarkText: {
    position: 'absolute',
    bottom: 36,
    alignSelf: 'center',
    fontSize: 108,
    fontWeight: '900',
    color: 'rgba(255,255,255,0.04)',
    letterSpacing: 4,
  },
  leftTapEdge: {
    position: 'absolute',
    top: 110,
    bottom: 70,
    left: 0,
    width: 44,
    zIndex: 5,
  },
  rightTapEdge: {
    position: 'absolute',
    top: 110,
    bottom: 70,
    right: 0,
    width: 44,
    zIndex: 5,
  },
  slideAnimatedBody: {
    paddingHorizontal: spacing.xl + 4,
    zIndex: 10,
  },
  overlayTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  progressTrackWrap: {
    flex: 1,
    paddingVertical: 5,
  },
  progressTrackBg: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFillFull: {
    height: '100%',
    width: '100%',
    borderRadius: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  topBarStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  topBarLabel: {
    ...typography.captionMedium,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  pausedPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  pausedPillText: {
    ...typography.micro,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  controlBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideCenter: {
    gap: spacing.md,
    alignItems: 'center',
  },
  eyebrowPillDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  eyebrowDarkText: {
    ...typography.micro,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  heroHeadline: {
    ...typography.h1,
    fontSize: 27,
    lineHeight: 34,
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  heroCopy: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  statGridRow: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    marginTop: spacing.xs,
  },
  glassStatCard: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    gap: 4,
  },
  glassStatNum: {
    ...typography.h1,
    fontSize: 28,
  },
  glassStatNumSmall: {
    ...typography.h3,
    color: colors.bgPrimary,
  },
  glassStatLabel: {
    ...typography.caption,
    color: '#D1D5DB',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    ...typography.micro,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  slideTitle: {
    ...typography.h1,
    fontSize: 24,
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  bigPct: {
    fontSize: 46,
    fontWeight: '900',
  },
  slideDesc: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 21,
  },
  windowBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(113,212,197,0.55)',
  },
  windowBadgeText: {
    ...typography.captionMedium,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  glassHighlightCard: {
    width: '100%',
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    gap: 4,
    alignItems: 'center',
  },
  glassEyebrow: {
    ...typography.micro,
    fontWeight: '700',
  },
  glassTitle: {
    ...typography.bodyBold,
    color: colors.bgPrimary,
    textAlign: 'center',
  },
  glassSub: {
    ...typography.caption,
    textAlign: 'center',
  },
  slideCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 3,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  slideCtaText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  posterCard: {
    width: '100%',
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: colors.bgPrimary,
    gap: spacing.sm,
  },
  posterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  posterBrand: {
    ...typography.h3,
    color: colors.brandOrangeDark,
    fontWeight: '800',
  },
  posterPeriodPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  posterPeriodText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  posterClass: {
    ...typography.h2,
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  posterTagline: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  posterDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.xs,
  },
  posterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  posterKey: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  posterVal: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  privacyCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  privacyLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  privacyTextWrap: {
    flex: 1,
    gap: 2,
  },
  privacyTitle: {
    ...typography.captionMedium,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  privacySub: {
    ...typography.micro,
    color: '#D1D5DB',
  },
  shareCta: {
    width: '100%',
  },
  bottomHintBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bottomHintText: {
    ...typography.micro,
    color: 'rgba(255,255,255,0.58)',
  },
  pressed: {
    opacity: 0.78,
  },
});
