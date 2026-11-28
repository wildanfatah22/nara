import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Ticket,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TransferDraft } from '@/app/navigation/types';
import { CustomNumpad, SourceAccountPickerModal } from '@/components';
import { useSahabatWondr } from '@/features/assistant/hooks/useSahabatWondr';
import { useTransaksiData } from '@/features/transaksi/hooks/useTransaksiData';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import {
  formatIDR,
  formatIDRInput,
  formatIDRMasked,
  getInitials,
} from '@/utils/formatters';
import { SYNTHETIC_QRIS_MERCHANTS } from './QrisScannerScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'QrisPayment'>;

export function QrisPaymentScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { accounts } = useTransaksiData();
  const { rewardsWallet } = useSahabatWondr();
  const selectedVoucherId = useUiStore((s) => s.selectedVoucherId);
  const setSelectedVoucherId = useUiStore((s) => s.setSelectedVoucherId);
  const isBalanceHidden = useUiStore((s) => s.isBalanceHidden);
  const toggleBalanceHidden = useUiStore((s) => s.toggleBalanceHidden);

  const defaultMerchant = SYNTHETIC_QRIS_MERCHANTS[0];
  const merchantName = route.params?.merchantName ?? defaultMerchant.merchantName;
  const merchantPan = route.params?.merchantPan ?? defaultMerchant.merchantPan;
  const merchantLocation =
    route.params?.merchantLocation ?? defaultMerchant.merchantLocation;
  const categoryCode = route.params?.categoryCode ?? defaultMerchant.categoryCode;
  const categoryName = route.params?.categoryName ?? defaultMerchant.categoryName;

  const [rawDigits, setRawDigits] = useState('0');
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [sourcePickerVisible, setSourcePickerVisible] = useState(false);
  const [voucherPickerVisible, setVoucherPickerVisible] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);

  const sourceAccount =
    accounts.find((a) => a.id === selectedSourceId) ?? accounts[0];
  const availableVouchers = useMemo(
    () => rewardsWallet?.vouchers.filter((v) => v.status === 'AVAILABLE') ?? [],
    [rewardsWallet]
  );
  const activeVoucher = useMemo(
    () => availableVouchers.find((v) => v.id === selectedVoucherId) ?? null,
    [availableVouchers, selectedVoucherId]
  );

  const amount = Number(rawDigits || '0');
  const discountAmount = activeVoucher
    ? Math.min(amount, activeVoucher.discountAmount)
    : 0;
  const netAmount = Math.max(0, amount - discountAmount);
  const hasInsufficientBalance =
    !sourceAccount || sourceAccount.effectiveBalance < netAmount;

  const formattedDigits =
    amount === 0
      ? '0'
      : formatIDRInput(amount).replace(/^Rp\s*/, '');

  const handleDigit = (digits: string) => {
    setAmountError(null);
    setRawDigits((prev) => {
      const base = prev === '0' ? '' : prev;
      const next = `${base}${digits}`.replace(/^0+/, '') || '0';
      return next.length > 9 ? prev : next;
    });
  };

  const handleBackspace = () => {
    setAmountError(null);
    setRawDigits((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  };

  const handleContinue = () => {
    if (amount < 1000) {
      setAmountError('Masukkan nominal minimal Rp1.000');
      return;
    }
    if (!sourceAccount || hasInsufficientBalance) {
      setAmountError('Saldo efektif pada rekening sumber tidak mencukupi');
      return;
    }

    const draft: TransferDraft = {
      inquiry: {
        inquiryToken: `qris_${Date.now()}`,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        recipient: {
          accountHolderName: merchantName,
          bankCode: 'QRIS',
          bankName: 'QRIS Merchant',
          accountNumber: categoryName,
          initials: getInitials(merchantName),
        },
        availableMethods: [
          { code: 'BI_FAST', label: 'QRIS Instan (Rp0)', adminFee: 0 },
        ],
        purposes: [{ code: 'PURCHASE', label: 'Pembayaran Merchant QRIS' }],
      },
      sourceAccountId: sourceAccount.id,
      sourceProductName: sourceAccount.productName,
      sourceAccountNumber: sourceAccount.accountNumber,
      sourceBalance: sourceAccount.effectiveBalance,
      amount,
      transferMethod: 'BI_FAST',
      transferMethodLabel: 'QRIS Instan (Bebas Biaya)',
      adminFee: 0,
      purposeCode: 'PURCHASE',
      purposeLabel: categoryName,
      note: '',
      assistantContext: {
        intentId: `intent_qris_${Date.now()}`,
        kind: 'QRIS',
        qrisPayload: {
          merchantName,
          categoryCode,
          categoryName,
          voucherId: activeVoucher?.id ?? null,
          originalAmount: amount,
          discountAmount,
        },
      },
    };
    navigation.navigate('TransferConfirm', { draft });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Left-aligned AppBar matching screenshot */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Pembayaran QRIS</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Merchant Identity Row */}
        <View style={styles.merchantRow}>
          <View style={styles.merchantAvatar}>
            <Text style={styles.merchantInitials}>
              {getInitials(merchantName)}
            </Text>
          </View>
          <View style={styles.merchantInfo}>
            <Text style={styles.merchantName}>{merchantName}</Text>
            <Text style={styles.merchantMeta}>Merchant PAN {merchantPan}</Text>
            <Text style={styles.merchantMeta}>{merchantLocation}</Text>
          </View>
        </View>

        {/* Nominal Input with Teal Underline */}
        <View style={styles.nominalSection}>
          <Text style={styles.fieldLabel}>Nominal</Text>
          <View style={styles.nominalLineWrap}>
            <Text style={styles.currencyPrefix}>Rp </Text>
            <Text
              style={[
                styles.amountText,
                amount === 0 && styles.amountPlaceholder,
              ]}
            >
              {formattedDigits}
            </Text>
          </View>
          {amountError ? (
            <Text style={styles.errorText}>{amountError}</Text>
          ) : null}

          {availableVouchers.length > 0 || activeVoucher ? (
            <Pressable
              onPress={() => setVoucherPickerVisible(true)}
              style={({ pressed }) => [styles.voucherPill, pressed && styles.pressed]}
            >
              <Ticket size={14} color={colors.brandOrangeDark} />
              <Text style={styles.voucherPillText} numberOfLines={1}>
                {activeVoucher
                  ? `${activeVoucher.title} (-${formatIDR(discountAmount)})`
                  : `Gunakan Voucher Diskon (${availableVouchers.length} tersedia)`}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Sumber Dana Section with Eye Toggle */}
        <View style={styles.sourceSection}>
          <View style={styles.sourceHeaderRow}>
            <Text style={styles.fieldLabel}>Sumber dana</Text>
            <Pressable
              onPress={toggleBalanceHidden}
              hitSlop={8}
              accessibilityLabel={
                isBalanceHidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'
              }
            >
              {isBalanceHidden ? (
                <EyeOff size={18} color={colors.textPrimary} />
              ) : (
                <Eye size={18} color={colors.textPrimary} />
              )}
            </Pressable>
          </View>

          <Pressable
            onPress={() => setSourcePickerVisible(true)}
            style={({ pressed }) => [styles.sourceCard, pressed && styles.pressed]}
          >
            <View style={styles.sourceTextWrap}>
              <Text style={styles.sourceProduct}>
                {sourceAccount?.productName ?? 'TAPLUS BNI'}
              </Text>
              <Text style={styles.sourceNumber}>
                {sourceAccount?.accountNumber ?? '1000000001'}
              </Text>
              <Text style={styles.sourceBalance}>
                {isBalanceHidden
                  ? formatIDRMasked()
                  : formatIDR(sourceAccount?.effectiveBalance ?? 0)}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textPrimary} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Bottom Numpad + Selesai CTA matching screenshot */}
      <View
        style={[
          styles.numpadDock,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <CustomNumpad
          onDigit={handleDigit}
          onBackspace={handleBackspace}
          onDone={handleContinue}
          doneLabel="Selesai"
          showTripleZero
        />
      </View>

      <SourceAccountPickerModal
        visible={sourcePickerVisible}
        accounts={accounts}
        selectedAccountId={sourceAccount?.id}
        onSelect={(acc) => {
          setSelectedSourceId(acc.id);
          setAmountError(null);
        }}
        onClose={() => setSourcePickerVisible(false)}
      />

      <Modal
        visible={voucherPickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setVoucherPickerVisible(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setVoucherPickerVisible(false)}
          />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
          >
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Pilih Voucher QRIS</Text>

            <Pressable
              onPress={() => {
                setSelectedVoucherId(null);
                setVoucherPickerVisible(false);
              }}
              style={styles.optionRow}
            >
              <Text style={styles.optionTitle}>Tanpa Voucher</Text>
              {activeVoucher === null ? (
                <Check size={18} color={colors.brandTealPressed} />
              ) : null}
            </Pressable>

            {availableVouchers.map((v) => {
              const selected = activeVoucher?.id === v.id;
              return (
                <Pressable
                  key={v.id}
                  onPress={() => {
                    setSelectedVoucherId(v.id);
                    setVoucherPickerVisible(false);
                  }}
                  style={styles.optionRow}
                >
                  <View>
                    <Text style={styles.optionTitle}>{v.title}</Text>
                    <Text style={styles.optionSub}>
                      Potongan {formatIDR(v.discountAmount)} · {v.expiryLabel}
                    </Text>
                  </View>
                  {selected ? (
                    <Check size={18} color={colors.brandTealPressed} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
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
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  merchantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  merchantAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  merchantInitials: {
    ...typography.bodyBold,
    color: colors.brandTealPressed,
  },
  merchantInfo: {
    flex: 1,
    gap: 2,
  },
  merchantName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  merchantMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  nominalSection: {
    gap: spacing.xs + 2,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  nominalLineWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingBottom: spacing.xs + 2,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.brandTeal,
  },
  currencyPrefix: {
    ...typography.h1,
    fontSize: 26,
    color: colors.textPrimary,
  },
  amountText: {
    ...typography.h1,
    fontSize: 26,
    color: colors.textPrimary,
  },
  amountPlaceholder: {
    color: colors.textMuted,
  },
  errorText: {
    ...typography.caption,
    color: colors.expenseCoral,
  },
  voucherPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.tileOrange,
  },
  voucherPillText: {
    ...typography.micro,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  sourceSection: {
    gap: spacing.sm,
  },
  sourceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  sourceTextWrap: {
    flex: 1,
    gap: 4,
  },
  sourceProduct: {
    ...typography.body,
    color: colors.textPrimary,
  },
  sourceNumber: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  sourceBalance: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  numpadDock: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
  },
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
    marginBottom: spacing.xs,
  },
  sheetTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  optionTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  optionSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.78,
  },
});
