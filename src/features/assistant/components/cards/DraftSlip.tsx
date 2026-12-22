import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '@/components';
import { colors, naraColors, radius, spacing, typography } from '@/theme';

export interface DraftSlipRow {
  label: string;
  value: string;
  emphasis?: boolean;
}

interface DraftSlipProps {
  /** Band label, e.g. "Draf transfer siap". */
  heading: string;
  /** One line under the band saying nothing moves before the PIN. */
  headingNote: string;
  title: string;
  subtitle: string;
  amount: string;
  rows: DraftSlipRow[];
  /** Screen-reader summary of the draft. */
  accessibilityLabel?: string;
  /** Optional block between the rows and the button (e.g. a large-amount warning). */
  notice?: React.ReactNode;
  ctaLabel: string;
  onPressCta: () => void;
}

/**
 * A transaction draft the user is about to confirm with their PIN: a cream band that says it
 * still needs the PIN, who it goes to beside the amount, the cost rows, then one button.
 */
export function DraftSlip({
  heading,
  headingNote,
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
    <View style={styles.card}>
      <View accessible accessibilityLabel={accessibilityLabel}>
        <View style={styles.band}>
          <View style={styles.bandTop}>
            <Text style={styles.heading}>{heading}</Text>
            <View style={styles.pinBadge}>
              <Text style={styles.pinBadgeText}>Butuh PIN</Text>
            </View>
          </View>
          <Text style={styles.headingNote}>{headingNote}</Text>
        </View>

        <View style={styles.body}>
          <View style={styles.who}>
            <View style={styles.whoText}>
              <Text style={styles.title} numberOfLines={2}>
                {title}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
            <Text style={styles.amount} adjustsFontSizeToFit numberOfLines={1}>
              {amount}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rows}>
            {rows.map((row) => (
              <View key={row.label} style={[styles.row, row.emphasis && styles.rowTotal]}>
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  band: {
    backgroundColor: naraColors.ivory,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: 2,
  },
  bandTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heading: {
    ...typography.micro,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: naraColors.orangeTextOnIvory,
  },
  pinBadge: {
    backgroundColor: colors.tileMint,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  pinBadgeText: {
    ...typography.micro,
    fontWeight: '700',
    color: colors.tealInk,
  },
  headingNote: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  who: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  whoText: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  amount: {
    ...typography.h2,
    fontWeight: '800',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    maxWidth: '55%',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
  },
  rows: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowTotal: {
    marginTop: spacing.xs,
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
