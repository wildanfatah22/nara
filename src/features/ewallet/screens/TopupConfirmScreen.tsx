import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { ScreenHeader, SlideToConfirm } from '@/components';
import { DraftExpiredSheet } from '@/features/transfer/components/DraftExpiredSheet';
import { isDraftExpired } from '@/features/transfer/utils/draftExpiry';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing, typography } from '@/theme';
import { maskHolderName, maskPhoneTail } from '@/utils/ewalletLink';
import { formatIDR } from '@/utils/formatters';

type Props = NativeStackScreenProps<RootStackParamList, 'TopupConfirm'>;

function createIdempotencyKey(): string {
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Konfirmasi top-up for e-wallets, from the top-up form and from NARA chat alike. */
export function TopupConfirmScreen({ navigation, route }: Props) {
  const { draft } = route.params;
  const insets = useSafeAreaInsets();
  const fullName = useAuthStore((s) => s.user?.fullName ?? '');
  const [isExpired, setIsExpired] = useState(false);
  // One key per confirmation: a double tap or retry cannot debit twice.
  const idempotencyKey = useMemo(() => createIdempotencyKey(), []);

  const { data: ewallets } = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });
  const walletBalance = ewallets?.find((w) => w.id === draft.assistantContext?.optionId)?.balance;
  const { recipient } = draft.inquiry;
  const total = draft.amount + draft.adminFee;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Konfirmasi top-up" align="start" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text style={styles.label}>Penerima</Text>
          <View style={styles.card}>
            <Text style={styles.cardLine}>{maskHolderName(fullName)}</Text>
            <Text style={styles.cardLine}>
              {recipient.bankName} • {maskPhoneTail(recipient.accountNumber)}
            </Text>
            {walletBalance != null ? (
              <Text style={styles.cardStrong}>{formatIDR(walletBalance)}</Text>
            ) : null}
          </View>
        </View>

        <View>
          <Text style={styles.label}>Sumber dana</Text>
          <View style={styles.card}>
            <Text style={styles.cardLine}>{fullName.toUpperCase()}</Text>
            <Text style={styles.cardLine}>
              {draft.sourceProductName} • {draft.sourceAccountNumber}
            </Text>
          </View>
        </View>

        <View>
          <Text style={styles.sectionTitle}>Detail top-up</Text>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailText}>Nominal</Text>
            <Text style={styles.detailText}>{formatIDR(draft.amount)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailText}>Biaya transaksi</Text>
            <Text style={styles.detailText}>{formatIDR(draft.adminFee)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatIDR(total)}</Text>
        </View>
        <SlideToConfirm
          label="Geser untuk top-up"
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  label: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.sm,
  },
  cardLine: {
    ...typography.body,
    color: colors.textPrimary,
  },
  cardStrong: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  detailText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.lg,
    backgroundColor: colors.bgPrimary,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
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
    ...typography.h2,
    color: colors.textPrimary,
  },
});
