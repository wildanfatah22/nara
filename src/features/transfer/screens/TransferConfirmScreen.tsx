import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { ScreenHeader, SlideToConfirm } from '@/components';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { DraftExpiredSheet } from '../components/DraftExpiredSheet';
import { isDraftExpired } from '../utils/draftExpiry';

type Props = NativeStackScreenProps<RootStackParamList, 'TransferConfirm'>;

function createIdempotencyKey(): string {
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function TransferConfirmScreen({ navigation, route }: Props) {
  const { draft } = route.params;
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const [showDetails, setShowDetails] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  // Idempotency key, one per confirmation session: a retry or double tap cannot debit twice.
  const idempotencyKey = useMemo(() => createIdempotencyKey(), []);
  const qrisDiscount = draft.assistantContext?.qrisPayload?.discountAmount ?? 0;
  const totalAmount = Math.max(0, draft.amount + draft.adminFee - qrisDiscount);
  const isQris = draft.assistantContext?.kind === 'QRIS';
  const isBillOrTopup =
    draft.assistantContext && draft.assistantContext.kind !== 'TRANSFER';

  const senderFullName = (user?.fullName ?? '').toUpperCase();

  const headerTitle = isQris
    ? 'Konfirmasi QRIS'
    : isBillOrTopup
      ? 'Konfirmasi pembayaran'
      : 'Konfirmasi transfer';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title={headerTitle} align="start" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {draft.extremeWarningText ? (
          <View style={styles.extremeWarningCard}>
            <AlertTriangle size={20} color={colors.expenseCoral} />
            <View style={styles.extremeWarningContent}>
              <Text style={styles.extremeWarningTitle}>Peringatan Nominal Besar</Text>
              <Text style={styles.extremeWarningBody}>{draft.extremeWarningText}</Text>
            </View>
          </View>
        ) : null}

        {/* The money's path: source on top, destination below, one rail between them. */}
        <View style={styles.route}>
          <View style={styles.stop}>
            <View style={styles.rail}>
              <View style={[styles.dot, styles.dotFrom]} />
              <View style={styles.railLine} />
            </View>
            <View style={[styles.stopBody, styles.stopBodyFirst]}>
              <Text style={styles.stopLabel}>Sumber dana</Text>
              <Text style={styles.stopTitle}>{senderFullName}</Text>
              <Text style={styles.stopSub}>
                {draft.sourceProductName} {draft.sourceAccountNumber}
              </Text>
            </View>
          </View>
          <View style={styles.stop}>
            <View style={styles.rail}>
              <View style={[styles.dot, styles.dotTo]} />
            </View>
            <View style={styles.stopBody}>
              <Text style={styles.stopLabel}>
                {isQris ? 'Merchant QRIS' : isBillOrTopup ? 'Tujuan pembayaran' : 'Penerima'}
              </Text>
              <Text style={styles.stopTitle}>{draft.inquiry.recipient.accountHolderName}</Text>
              <Text style={styles.stopSub}>
                {draft.inquiry.recipient.bankName} {draft.inquiry.recipient.accountNumber}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.detailBlock}>
          <Text style={styles.detailHeading}>
            {isQris ? 'Detail pembayaran' : 'Detail transfer'}
          </Text>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Nominal</Text>
            <Text style={styles.kvValue}>{formatIDR(draft.amount)}</Text>
          </View>

          {qrisDiscount > 0 ? (
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>Potongan Voucher</Text>
              <Text style={styles.kvValue}>-{formatIDR(qrisDiscount)}</Text>
            </View>
          ) : (
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>Biaya transaksi</Text>
              <Text style={styles.kvValue}>{formatIDR(draft.adminFee)}</Text>
            </View>
          )}

          {showDetails ? (
            <View style={styles.extraDetails}>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>
                  {isQris ? 'Metode pembayaran' : 'Metode transfer'}
                </Text>
                <Text style={styles.kvValue}>{draft.transferMethodLabel}</Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>
                  {isQris ? 'Kategori' : 'Tujuan transaksi'}
                </Text>
                <Text style={styles.kvValue}>{draft.purposeLabel}</Text>
              </View>
              {draft.note ? (
                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Catatan</Text>
                  <Text style={styles.kvValue}>{draft.note}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <Pressable
            onPress={() => setShowDetails((prev) => !prev)}
            style={styles.expandBtn}
          >
            <Text style={styles.expandText}>
              {showDetails ? 'Tutup detail' : 'Lihat detail'}
            </Text>
            {showDetails ? (
              <ChevronUp size={16} color={colors.brandOrangeDark} />
            ) : (
              <ChevronDown size={16} color={colors.brandOrangeDark} />
            )}
          </Pressable>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatIDR(totalAmount)}</Text>
        </View>

        <SlideToConfirm
          label={isBillOrTopup ? 'Geser untuk bayar' : 'Geser untuk transfer'}
          onConfirm={() => {
            if (isDraftExpired(draft)) {
              setIsExpired(true);
              return;
            }
            navigation.navigate('PinVerification', { draft, idempotencyKey });
          }}
        />
      </View>

      <DraftExpiredSheet visible={isExpired} onDismiss={() => setIsExpired(false)} />
    </SafeAreaView>
  );
}

const DOT = 10;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  route: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  stop: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  rail: {
    width: DOT,
    alignItems: 'center',
    paddingTop: 5,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
  },
  dotFrom: {
    backgroundColor: colors.brandOrange,
  },
  dotTo: {
    backgroundColor: colors.brandTealPressed,
  },
  railLine: {
    flex: 1,
    width: 2,
    marginVertical: 4,
    borderRadius: 1,
    backgroundColor: colors.dotInactive,
  },
  stopBody: {
    flex: 1,
    gap: 2,
  },
  stopBodyFirst: {
    paddingBottom: spacing.lg,
  },
  stopLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  stopTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  stopSub: {
    ...typography.body,
    color: colors.textSecondary,
  },
  detailBlock: {
    gap: spacing.md,
  },
  detailHeading: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  kvLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  kvValue: {
    ...typography.body,
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  extraDetails: {
    gap: spacing.md,
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: spacing.xs,
  },
  expandText: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  footer: {
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  totalValue: {
    ...typography.h1,
    fontSize: 22,
    color: colors.textPrimary,
  },
  extremeWarningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
    backgroundColor: colors.dangerSurface,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  extremeWarningContent: {
    flex: 1,
    gap: 2,
  },
  extremeWarningTitle: {
    ...typography.bodyBold,
    color: colors.expenseCoral,
  },
  extremeWarningBody: {
    ...typography.caption,
    color: colors.textPrimary,
    lineHeight: 18,
  },
});
