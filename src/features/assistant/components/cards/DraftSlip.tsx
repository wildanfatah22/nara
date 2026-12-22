import React, { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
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
  /** Band label once the draft was executed, e.g. "Transfer selesai". */
  doneHeading: string;
  /** The draft was executed: the card locks and shows it is done. */
  isDone?: boolean;
  /** When the inquiry token dies (ms). Past it the card locks as expired. */
  expiresAt?: number;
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
  doneHeading,
  isDone = false,
  expiresAt,
  title,
  subtitle,
  amount,
  rows,
  accessibilityLabel,
  notice,
  ctaLabel,
  onPressCta,
}: DraftSlipProps) {
  const [isExpired, setIsExpired] = useHasPassed(expiresAt);
  // A done draft stays "done" even after its token's time has run out.
  const status: 'ready' | 'done' | 'expired' = isDone ? 'done' : isExpired ? 'expired' : 'ready';
  const band = BAND[status];

  const handlePress = () => {
    // The timer can lag behind (app in background): check the clock once more before leaving.
    if (expiresAt !== undefined && Date.now() >= expiresAt) {
      setIsExpired(true);
      return;
    }
    onPressCta();
  };

  return (
    <View style={styles.card}>
      <View
        accessible
        accessibilityLabel={[band.a11yPrefix, accessibilityLabel].filter(Boolean).join(' ')}
      >
        <View style={[styles.band, status === 'expired' && styles.bandExpired]}>
          <View style={styles.bandTop}>
            <Text style={[styles.heading, status === 'expired' && styles.headingExpired]}>
              {status === 'done'
                ? doneHeading
                : status === 'expired'
                  ? 'Draf kedaluwarsa'
                  : heading}
            </Text>
            <View style={[styles.pinBadge, status === 'expired' && styles.badgeExpired]}>
              {status === 'done' ? <CheckCircle2 size={12} color={colors.tealInk} /> : null}
              <Text style={[styles.pinBadgeText, status === 'expired' && styles.badgeTextExpired]}>
                {band.badge}
              </Text>
            </View>
          </View>
          <Text style={styles.headingNote}>{band.note ?? headingNote}</Text>
        </View>

        <View style={[styles.body, status !== 'ready' && styles.bodyLocked]}>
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

      {status === 'ready' ? (
        <View style={styles.footer}>
          {notice}
          <PrimaryButton label={ctaLabel} onPress={handlePress} style={styles.cta} />
        </View>
      ) : (
        <View style={styles.footerLocked} />
      )}
    </View>
  );
}

const BAND = {
  ready: { badge: 'Butuh PIN', note: undefined, a11yPrefix: '' },
  done: {
    badge: 'Selesai',
    note: 'Draf ini sudah dipakai. Ketik lagi kalau mau transaksi baru.',
    a11yPrefix: 'Sudah selesai.',
  },
  expired: {
    badge: 'Kedaluwarsa',
    note: 'Draf ini lewat 5 menit. Ketik lagi supaya NARA buat draf baru.',
    a11yPrefix: 'Kedaluwarsa.',
  },
} as const;

/** True once `deadline` (ms) has passed: one timer, rechecked when the app comes back. */
function useHasPassed(deadline?: number): [boolean, (value: boolean) => void] {
  const passed = () => deadline !== undefined && Date.now() >= deadline;
  const [hasPassed, setHasPassed] = useState(passed);

  useEffect(() => {
    if (deadline === undefined || hasPassed) return;
    const timer = setTimeout(() => setHasPassed(true), Math.max(0, deadline - Date.now()));
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() >= deadline) setHasPassed(true);
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [deadline, hasPassed]);

  return [hasPassed, setHasPassed];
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
  bandExpired: {
    backgroundColor: colors.tileGray,
  },
  headingExpired: {
    color: colors.textSecondary,
  },
  badgeExpired: {
    backgroundColor: colors.surfaceMuted,
  },
  badgeTextExpired: {
    color: colors.textSecondary,
  },
  bodyLocked: {
    opacity: 0.6,
  },
  footerLocked: {
    height: spacing.lg,
  },
  pinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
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
