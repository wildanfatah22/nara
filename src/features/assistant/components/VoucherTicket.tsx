import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { VoucherItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

interface VoucherTicketProps {
  voucher: VoucherItem;
  /** Background of the screen behind the ticket, so the side notches look cut out. */
  surfaceColor?: string;
  isSelected?: boolean;
  /** Button or check mark under the details. */
  children?: React.ReactNode;
}

const NOTCH = 14;
const STUB_WIDTH = 96;

/**
 * A voucher as a tear-off ticket: the discount on the stub, details on the body, a dashed tear
 * line with two notches between them. Used vouchers are shown faded.
 */
export function VoucherTicket({
  voucher,
  surfaceColor = colors.bgPrimary,
  isSelected = false,
  children,
}: VoucherTicketProps) {
  const isUsed = voucher.status === 'USED';
  const notch = [styles.notch, { backgroundColor: surfaceColor }];

  return (
    <View
      style={[styles.ticket, isSelected && styles.ticketSelected, isUsed && styles.ticketUsed]}
      accessible={!children}
      accessibilityLabel={`Voucher ${voucher.title}, potongan ${formatIDR(voucher.discountAmount)}, ${voucher.expiryLabel}`}
    >
      <View style={styles.stub}>
        <Text style={styles.stubLabel}>Potongan</Text>
        <Text style={styles.stubAmount} adjustsFontSizeToFit numberOfLines={1}>
          {formatIDR(voucher.discountAmount)}
        </Text>
      </View>

      <View style={styles.tearLine}>
        <View style={[notch, styles.notchTop]} />
        <View style={styles.dashes} />
        <View style={[notch, styles.notchBottom]} />
      </View>

      <View style={styles.body}>
        <Text style={styles.title}>{voucher.title}</Text>
        <Text style={styles.scope}>{voucher.merchantScope}</Text>
        <Text style={styles.expiry}>{isUsed ? 'Sudah digunakan' : voucher.expiryLabel}</Text>
        {children ? <View style={styles.action}>{children}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: {
    flexDirection: 'row',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
    overflow: 'hidden',
  },
  ticketSelected: {
    borderColor: colors.brandOrange,
  },
  ticketUsed: {
    opacity: 0.55,
  },
  stub: {
    width: STUB_WIDTH,
    backgroundColor: colors.tileOrange,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  stubLabel: {
    ...typography.caption,
    color: colors.brandOrangeDark,
  },
  stubAmount: {
    ...typography.h3,
    fontWeight: '800',
    color: colors.brandOrangeDark,
  },
  tearLine: {
    width: NOTCH,
    marginHorizontal: -NOTCH / 2,
    alignItems: 'center',
    zIndex: 1,
  },
  dashes: {
    flex: 1,
    borderLeftWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dotInactive,
  },
  notch: {
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  notchTop: {
    marginTop: -NOTCH / 2,
  },
  notchBottom: {
    marginBottom: -NOTCH / 2,
  },
  body: {
    flex: 1,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    gap: 2,
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  scope: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  expiry: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    marginTop: 2,
  },
  action: {
    marginTop: spacing.sm,
  },
});
