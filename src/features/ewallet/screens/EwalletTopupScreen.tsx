import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Eye, EyeOff, Wallet } from 'lucide-react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { CustomNumpad, PrimaryButton, ScreenHeader, SourceAccountPickerModal } from '@/components';
import { useAccounts } from '@/features/transaksi/hooks/useTransaksiData';
import { draftFromTopupBill } from '@/features/transfer/utils/transferDraftBuilders';
import { apiService } from '@/services';
import { ApiClientError, type AccountItem } from '@/services/api/types';
import { queryKeys } from '@/services/api/queryKeys';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing, typography } from '@/theme';
import { maskHolderName, maskPhoneTail } from '@/utils/ewalletLink';
import { formatIDR, formatIDRMasked, formatThousandsID } from '@/utils/formatters';
import { providerAccent } from '../utils/providerAccent';

type Props = NativeStackScreenProps<RootStackParamList, 'EwalletTopup'>;

const PRESET_AMOUNTS = [20_000, 50_000, 100_000, 150_000, 200_000, 500_000];
const MAX_AMOUNT_DIGITS = 10;

/** Provider limits come back as English validation errors with min/max in `details`. */
function topupErrorMessage(err: unknown): string {
  if (!(err instanceof ApiClientError)) return 'Gagal menyiapkan top-up. Coba lagi.';
  const { minAmount, maxAmount } = err.details ?? {};
  if (typeof minAmount === 'number') return `Minimal top-up ${formatIDR(minAmount)}.`;
  if (typeof maxAmount === 'number') return `Maksimal top-up ${formatIDR(maxAmount)}.`;
  return err.message;
}

/** Top-up form for any linked e-wallet: amount, source account, then Konfirmasi top-up. */
export function EwalletTopupScreen({ navigation, route }: Props) {
  const { providerCode } = route.params;
  const insets = useSafeAreaInsets();
  const fullName = useAuthStore((s) => s.user?.fullName ?? '');
  const { accounts } = useAccounts();
  const { data: ewallets } = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });
  const wallet = ewallets?.find(
    (w) => w.isLinked && w.providerCode.toUpperCase() === providerCode.toUpperCase()
  );
  const name = wallet?.providerName ?? providerCode;
  const accent = providerAccent(providerCode);

  const [amountDigits, setAmountDigits] = useState('');
  const [isNumpadOpen, setIsNumpadOpen] = useState(true);
  const [pickedSource, setPickedSource] = useState<AccountItem | null>(null);
  const source = pickedSource ?? accounts.find((a) => a.isPrimary) ?? accounts[0] ?? null;
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isSourceBalanceHidden, setIsSourceBalanceHidden] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const amount = Number(amountDigits || '0');

  const inquiry = useMutation({
    mutationFn: () =>
      apiService.inquireTopupBill({
        ewalletAccountId: wallet?.id ?? '',
        sourceAccountId: source?.id ?? '',
        amount,
      }),
    onSuccess: (res) => {
      if (res.payload?.kind === 'TOPUP_BILL_INTENT') {
        navigation.navigate('TopupConfirm', {
          draft: draftFromTopupBill(res.payload, res.intentId),
        });
        return;
      }
      // Insufficient balance or the wallet was unlinked meanwhile: the backend explains why.
      setErrorMsg(res.replyText);
    },
    onError: (err) => setErrorMsg(topupErrorMessage(err)),
  });

  const changeAmount = (next: string) => {
    setErrorMsg(null);
    setAmountDigits(next.replace(/^0+/, '').slice(0, MAX_AMOUNT_DIGITS));
  };

  if (ewallets && !wallet) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title={`Top-up ${name}`} align="start" />
        <View style={styles.unlinked}>
          <Text style={styles.unlinkedText}>{name} belum tersambung ke wondr.</Text>
          <PrimaryButton
            label={`Sambungin ${name}`}
            onPress={() => navigation.replace('EwalletLink', { providerCode })}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title={`Top-up ${name}`} align="start" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.walletRow}>
          <View style={[styles.walletLogo, { backgroundColor: accent }]}>
            <Wallet size={30} color={colors.bgPrimary} strokeWidth={2.2} />
          </View>
          <View style={styles.walletText}>
            <Text style={styles.walletMeta}>{maskHolderName(fullName)}</Text>
            <Text style={styles.walletMeta}>
              {wallet?.maskedPhoneNumber ? maskPhoneTail(wallet.maskedPhoneNumber) : ' '}
            </Text>
            <Text style={styles.walletBalance}>Saldo: {formatIDR(wallet?.balance ?? 0)}</Text>
          </View>
        </View>

        <View>
          <Text style={styles.label}>Nominal</Text>
          <Pressable
            onPress={() => setIsNumpadOpen(true)}
            style={styles.amountField}
            accessibilityRole="button"
            accessibilityLabel={`Nominal ${formatIDR(amount)}`}
          >
            <Text style={styles.amountPrefix}>Rp</Text>
            <Text style={[styles.amountValue, !amountDigits && styles.amountPlaceholder]}>
              {amountDigits ? formatThousandsID(amount) : '0'}
            </Text>
          </Pressable>
          {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}
        </View>

        <View>
          <Text style={styles.label}>Pilih nominal</Text>
          <View style={styles.presetGrid}>
            {PRESET_AMOUNTS.map((preset) => {
              const selected = preset === amount;
              return (
                <Pressable
                  key={preset}
                  onPress={() => {
                    changeAmount(String(preset));
                    setIsNumpadOpen(false);
                  }}
                  style={[styles.preset, selected && styles.presetSelected]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={styles.presetText}>{formatIDR(preset)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <View style={styles.sourceHeader}>
            <Text style={styles.label}>Sumber dana</Text>
            <Pressable
              onPress={() => setIsSourceBalanceHidden((prev) => !prev)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={isSourceBalanceHidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            >
              {isSourceBalanceHidden ? (
                <Eye size={20} color={colors.textPrimary} />
              ) : (
                <EyeOff size={20} color={colors.textPrimary} />
              )}
            </Pressable>
          </View>
          <Pressable
            onPress={() => setIsPickerOpen(true)}
            style={styles.sourceCard}
            accessibilityRole="button"
            accessibilityLabel="Pilih sumber dana"
          >
            <View style={styles.sourceText}>
              <Text style={styles.sourceLine}>{source?.productName ?? ' '}</Text>
              <Text style={styles.sourceLine}>{source?.accountNumber ?? ' '}</Text>
              <Text style={styles.sourceBalance}>
                {isSourceBalanceHidden
                  ? formatIDRMasked()
                  : formatIDR(source?.effectiveBalance ?? 0)}
              </Text>
            </View>
            <ChevronRight size={22} color={colors.textPrimary} />
          </Pressable>
        </View>
      </ScrollView>

      {isNumpadOpen ? (
        <View style={{ paddingBottom: insets.bottom }}>
          <CustomNumpad
            onDigit={(digits) => changeAmount(amountDigits + digits)}
            onBackspace={() => changeAmount(amountDigits.slice(0, -1))}
            onDone={() => setIsNumpadOpen(false)}
          />
        </View>
      ) : (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <PrimaryButton
            label={inquiry.isPending ? 'Menyiapkan…' : 'Lanjut'}
            disabled={amount <= 0 || !source || !wallet || inquiry.isPending}
            onPress={() => {
              setErrorMsg(null);
              inquiry.mutate();
            }}
          />
        </View>
      )}

      <SourceAccountPickerModal
        visible={isPickerOpen}
        accounts={accounts}
        selectedAccountId={source?.id}
        onSelect={(account) => {
          setPickedSource(account);
          setErrorMsg(null);
          setIsPickerOpen(false);
        }}
        onClose={() => setIsPickerOpen(false)}
      />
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
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  walletLogo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletText: {
    flex: 1,
    gap: 4,
  },
  walletMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  walletBalance: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  amountField: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: colors.tealInk,
  },
  amountPrefix: {
    ...typography.displayAmount,
    color: colors.textPrimary,
  },
  amountValue: {
    ...typography.displayAmount,
    color: colors.textPrimary,
  },
  amountPlaceholder: {
    color: colors.textMuted,
  },
  error: {
    ...typography.caption,
    color: colors.expenseCoral,
    marginTop: spacing.sm,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },
  preset: {
    width: '48%',
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
  },
  presetSelected: {
    borderColor: colors.tealInk,
    backgroundColor: colors.infoMint,
  },
  presetText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  sourceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  sourceText: {
    flex: 1,
    gap: 4,
  },
  sourceLine: {
    ...typography.body,
    color: colors.textPrimary,
  },
  sourceBalance: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
  unlinked: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  unlinkedText: {
    ...typography.body,
    color: colors.textPrimary,
  },
});
