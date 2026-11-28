import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { PrimaryButton } from '@/components';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

type Props = NativeStackScreenProps<RootStackParamList, 'TransferConfirm'>;

function createIdempotencyKey(): string {
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function TransferConfirmScreen({ navigation, route }: Props) {
  const { draft } = route.params;
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const [showDetails, setShowDetails] = useState(false);

  // Unique per confirmation session to prevent double transfer on retries/double-tap
  const idempotencyKey = useMemo(() => createIdempotencyKey(), []);
  const qrisDiscount = draft.assistantContext?.qrisPayload?.discountAmount ?? 0;
  const totalAmount = Math.max(0, draft.amount + draft.adminFee - qrisDiscount);
  const isQris = draft.assistantContext?.kind === 'QRIS';
  const isBillOrTopup =
    draft.assistantContext && draft.assistantContext.kind !== 'TRANSFER';

  const senderFullName = (user?.fullName ?? 'Nara Pratama').toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Left-aligned AppBar matching reference screenshot */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {isQris
            ? 'Konfirmasi QRIS'
            : isBillOrTopup
              ? 'Konfirmasi pembayaran'
              : 'Konfirmasi transfer'}
        </Text>
      </View>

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

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>
            {isQris ? 'Merchant QRIS' : isBillOrTopup ? 'Tujuan pembayaran' : 'Penerima'}
          </Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {draft.inquiry.recipient.accountHolderName}
            </Text>
            <Text style={styles.cardSub}>
              {draft.inquiry.recipient.bankName} · {draft.inquiry.recipient.accountNumber}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Sumber dana</Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{senderFullName}</Text>
            <Text style={styles.cardSub}>
              {draft.sourceProductName} · {draft.sourceAccountNumber}
            </Text>
          </View>
        </View>

        {/* Detail Transfer flat white layout with horizontal divider matching screenshot */}
        <View style={styles.detailBlock}>
          <Text style={styles.detailHeading}>
            {isQris ? 'Detail pembayaran' : 'Detail transfer'}
          </Text>
          <View style={styles.divider} />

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
              {showDetails ? 'Tutup Detail' : 'Lihat Detail'}
            </Text>
            {showDetails ? (
              <ChevronUp size={16} color={colors.brandOrangeDark} />
            ) : (
              <ChevronDown size={16} color={colors.brandOrangeDark} />
            )}
          </Pressable>
        </View>
      </ScrollView>

      {/* Sticky Footer */}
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

        <PrimaryButton
          label={isBillOrTopup ? 'Bayar Sekarang' : 'Transfer Sekarang'}
          onPress={() =>
            navigation.navigate('PinVerification', { draft, idempotencyKey })
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.xs + 2,
  },
  sectionLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cardTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  cardSub: {
    ...typography.body,
    color: colors.textSecondary,
  },
  detailBlock: {
    marginTop: spacing.xs,
    gap: spacing.md,
  },
  detailHeading: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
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
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.bgSecondary,
    gap: spacing.sm,
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingTop: spacing.xs,
  },
  expandText: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  footer: {
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: spacing.md,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    ...typography.body,
    color: colors.textPrimary,
  },
  totalValue: {
    ...typography.h1,
    fontSize: 22,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
  extremeWarningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
    backgroundColor: '#FFF1F0',
    borderWidth: 1,
    borderColor: colors.expenseCoral,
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
