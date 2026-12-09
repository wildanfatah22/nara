import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';

const DASH_COUNT = 28;
const NOTCH_SIZE = 18;

export interface DraftSlipRow {
  label: string;
  value: string;
  emphasis?: boolean;
}

interface DraftSlipProps {
  /** Short phrase before the title, e.g. "Transfer ke". */
  lead: string;
  title: string;
  subtitle: string;
  amount: string;
  rows: DraftSlipRow[];
  /** Screen-reader summary of everything above the tear line and the amount block. */
  accessibilityLabel?: string;
  /** Optional block between the rows and the button (e.g. a large-amount warning). */
  notice?: React.ReactNode;
  ctaLabel: string;
  onPressCta: () => void;
}

/**
 * A transaction draft drawn like a bank slip: who it goes to on top, a torn edge, then the
 * amount. Only used for drafts the user is about to confirm with their PIN, so it stands
 * apart from the informational cards.
 */
export function DraftSlip({
  lead,
  title,
  subtitle,
  amount,
  rows,
  accessibilityLabel,
  notice,
  ctaLabel,
  onPressCta,
}: DraftSlipProps) {
  return (
    <View style={styles.slip}>
      <View accessible accessibilityLabel={accessibilityLabel}>
        <View style={styles.top}>
          <Text style={styles.lead}>{lead}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        <TearLine />

        <View style={styles.bottom}>
          <Text style={styles.amount} adjustsFontSizeToFit numberOfLines={1}>
            {amount}
          </Text>
          <View style={styles.rows}>
            {rows.map((row) => (
              <View key={row.label} style={styles.row}>
                <Text style={[styles.rowLabel, row.emphasis && styles.rowStrong]}>{row.label}</Text>
                <Text style={[styles.rowValue, row.emphasis && styles.rowStrong]}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        {notice}
        <PrimaryButton label={ctaLabel} onPress={onPressCta} style={styles.cta} />
      </View>
    </View>
  );
}

/** Dashed tear with a half-circle bite on each side (the bites take the chat background). */
function TearLine() {
  return (
    <View style={styles.tear} importantForAccessibility="no-hide-descendants">
      <View style={[styles.notch, styles.notchLeft]} />
      <View style={styles.dashes}>
        {Array.from({ length: DASH_COUNT }, (_, i) => (
          <View key={i} style={styles.dash} />
        ))}
      </View>
      <View style={[styles.notch, styles.notchRight]} />
    </View>
  );
}

const styles = StyleSheet.create({
  slip: {
    backgroundColor: colors.infoMint,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  top: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: 2,
  },
  lead: {
    ...typography.caption,
    color: colors.tealInk,
  },
  title: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  tear: {
    height: NOTCH_SIZE,
    justifyContent: 'center',
  },
  dashes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: NOTCH_SIZE / 2 + spacing.sm,
    overflow: 'hidden',
  },
  dash: {
    width: 5,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: colors.tealMint,
  },
  notch: {
    position: 'absolute',
    width: NOTCH_SIZE,
    height: NOTCH_SIZE,
    borderRadius: NOTCH_SIZE / 2,
    backgroundColor: colors.bgPrimary,
  },
  notchLeft: {
    left: -NOTCH_SIZE / 2,
  },
  notchRight: {
    right: -NOTCH_SIZE / 2,
  },
  bottom: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  amount: {
    ...typography.displayAmount,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  rows: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  rowValue: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  rowStrong: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  footer: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  cta: {
    height: 46,
  },
});
