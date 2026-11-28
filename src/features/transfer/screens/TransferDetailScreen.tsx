import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  XCircle,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TransferDraft } from '@/app/navigation/types';
import { CustomNumpad, PrimaryButton, SourceAccountPickerModal } from '@/components';
import { useTransaksiData } from '@/features/transaksi/hooks/useTransaksiData';
import type { TransferMethodOption, TransferPurposeOption } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatIDRInput, formatIDRMasked } from '@/utils/formatters';
import { MAX_TRANSFER_NOTE_LENGTH, validateTransferAmount } from '@/utils/validators';

type Props = NativeStackScreenProps<RootStackParamList, 'TransferDetail'>;

type ActivePicker = 'METHOD' | 'PURPOSE' | null;

export function TransferDetailScreen({ navigation, route }: Props) {
  const { inquiry } = route.params;
  const insets = useSafeAreaInsets();
  const openComingSoon = useUiStore((s) => s.openComingSoon);

  const { accounts } = useTransaksiData();
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [sourcePickerVisible, setSourcePickerVisible] = useState(false);
  const sourceAccount =
    accounts.find((a) => a.id === selectedSourceId) ?? accounts[0];

  const [rawDigits, setRawDigits] = useState('0');
  const [isNumpadVisible, setIsNumpadVisible] = useState(true);
  const [hideSourceBalance, setHideSourceBalance] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<TransferMethodOption>(
    inquiry.availableMethods[0] ?? {
      code: 'BI_FAST',
      label: 'Transfer BI Fast (Rp2.500)',
      adminFee: 2500,
    }
  );
  const [selectedPurpose, setSelectedPurpose] = useState<TransferPurposeOption>(
    inquiry.purposes[0] ?? { code: 'OTHERS', label: 'Lainnya' }
  );
  const [note, setNote] = useState('');
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);

  const numericAmount = useMemo(() => Number(rawDigits || '0'), [rawDigits]);
  const sourceBalance = sourceAccount?.effectiveBalance ?? 0;

  const amountValidation = useMemo(
    () => validateTransferAmount(numericAmount, sourceBalance, selectedMethod.adminFee),
    [numericAmount, sourceBalance, selectedMethod.adminFee]
  );

  const handleDigit = (digits: string) => {
    setRawDigits((prev) => {
      const base = prev === '0' ? '' : prev;
      const next = `${base}${digits}`.replace(/^0+/, '') || '0';
      return next.length > 11 ? prev : next;
    });
  };

  const handleBackspace = () => {
    setRawDigits((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  };

  const handleContinue = () => {
    if (!sourceAccount || !amountValidation.valid) return;
    const draft: TransferDraft = {
      inquiry,
      sourceAccountId: sourceAccount.id,
      sourceProductName: sourceAccount.productName,
      sourceAccountNumber: sourceAccount.accountNumber,
      sourceBalance: sourceAccount.effectiveBalance,
      amount: numericAmount,
      transferMethod: selectedMethod.code,
      transferMethodLabel: selectedMethod.label,
      adminFee: selectedMethod.adminFee,
      purposeCode: selectedPurpose.code,
      purposeLabel: selectedPurpose.label,
      note: note.trim(),
    };
    navigation.navigate('TransferConfirm', { draft });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* AppBar */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Detail transfer</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Recipient Header */}
          <View style={styles.recipientRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{inquiry.recipient.initials}</Text>
            </View>
            <View style={styles.recipientInfo}>
              <Text style={styles.recipientName} numberOfLines={1}>
                {inquiry.recipient.accountHolderName}
              </Text>
              <Text style={styles.recipientSub}>
                {inquiry.recipient.bankName} · {inquiry.recipient.accountNumber}
              </Text>
            </View>
          </View>

          {/* Nominal Input Display (Triggers in-app CustomNumpad, NEVER OS keyboard) */}
          <View style={styles.nominalBlock}>
            <Text style={styles.fieldCaption}>Nominal</Text>
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setIsNumpadVisible(true);
              }}
              style={styles.nominalRow}
            >
              <Text style={styles.nominalText}>{formatIDRInput(numericAmount)}</Text>
              {numericAmount > 0 ? (
                <Pressable
                  onPress={() => setRawDigits('0')}
                  hitSlop={10}
                  accessibilityLabel="Hapus nominal"
                >
                  <XCircle size={20} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </Pressable>
            {numericAmount > 0 && !amountValidation.valid && amountValidation.errorMessage ? (
              <Text style={styles.errorText}>{amountValidation.errorMessage}</Text>
            ) : null}
          </View>

          {/* Sumber Dana */}
          <View style={styles.fieldGroup}>
            <View style={styles.sumberHeader}>
              <Text style={styles.fieldCaption}>Sumber dana</Text>
              <Pressable
                onPress={() => setHideSourceBalance((prev) => !prev)}
                hitSlop={8}
              >
                {hideSourceBalance ? (
                  <EyeOff size={16} color={colors.textSecondary} />
                ) : (
                  <Eye size={16} color={colors.textSecondary} />
                )}
              </Pressable>
            </View>

            <Pressable
              onPress={() => setSourcePickerVisible(true)}
              style={({ pressed }) => [styles.cardBox, pressed && styles.pressed]}
            >
              <View style={styles.cardBoxLeft}>
                <Text style={styles.cardBold}>
                  {sourceAccount?.productName ?? 'TAPLUS BNI'}
                </Text>
                <Text style={styles.cardSub}>
                  {sourceAccount?.accountNumber ?? '1000000001'}
                </Text>
                <Text style={styles.cardBold}>
                  {hideSourceBalance ? formatIDRMasked() : formatIDR(sourceBalance)}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Metode Transfer */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldCaption}>Metode transfer</Text>
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setIsNumpadVisible(false);
                setActivePicker('METHOD');
              }}
              style={({ pressed }) => [styles.selectBox, pressed && styles.pressed]}
            >
              <Text style={styles.selectValue}>{selectedMethod.label}</Text>
              <ChevronDown size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Tujuan Transaksi */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldCaption}>Tujuan transaksi</Text>
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setIsNumpadVisible(false);
                setActivePicker('PURPOSE');
              }}
              style={({ pressed }) => [styles.selectBox, pressed && styles.pressed]}
            >
              <Text style={styles.selectValue}>{selectedPurpose.label}</Text>
              <ChevronDown size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Catatan */}
          <View style={styles.fieldGroup}>
            <TextInput
              value={note}
              onFocus={() => setIsNumpadVisible(false)}
              onChangeText={(txt) => setNote(txt.slice(0, MAX_TRANSFER_NOTE_LENGTH))}
              maxLength={MAX_TRANSFER_NOTE_LENGTH}
              placeholder="Catatan (opsional)"
              placeholderTextColor={colors.textMuted}
              style={styles.noteInput}
            />
            <Text style={styles.noteCounter}>
              {note.length}/{MAX_TRANSFER_NOTE_LENGTH}
            </Text>
          </View>
        </ScrollView>

        {isNumpadVisible ? (
          <CustomNumpad
            onDigit={handleDigit}
            onBackspace={handleBackspace}
            onDone={() => setIsNumpadVisible(false)}
          />
        ) : (
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: Math.max(insets.bottom, spacing.md) },
            ]}
          >
            <Pressable
              onPress={() => openComingSoon('Jadwal Transfer')}
              style={({ pressed }) => [styles.calendarBtn, pressed && styles.pressed]}
              accessibilityLabel="Jadwal transfer"
            >
              <Calendar size={20} color={colors.textPrimary} />
            </Pressable>

            <PrimaryButton
              label="Lanjut"
              disabled={!amountValidation.valid}
              onPress={handleContinue}
              style={styles.continueBtn}
            />
          </View>
        )}
      </KeyboardAvoidingView>

      {/* Picker Modal for Transfer Method / Purpose */}
      <Modal
        visible={activePicker !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setActivePicker(null)}
          />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
          >
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>
              {activePicker === 'METHOD'
                ? 'Pilih Metode Transfer'
                : 'Pilih Tujuan Transaksi'}
            </Text>

            {activePicker === 'METHOD'
              ? inquiry.availableMethods.map((m) => (
                  <Pressable
                    key={m.code}
                    onPress={() => {
                      setSelectedMethod(m);
                      setActivePicker(null);
                    }}
                    style={styles.optionRow}
                  >
                    <Text style={styles.optionLabel}>{m.label}</Text>
                    {selectedMethod.code === m.code ? (
                      <Check size={18} color={colors.brandTealPressed} />
                    ) : null}
                  </Pressable>
                ))
              : inquiry.purposes.map((p) => (
                  <Pressable
                    key={p.code}
                    onPress={() => {
                      setSelectedPurpose(p);
                      setActivePicker(null);
                    }}
                    style={styles.optionRow}
                  >
                    <Text style={styles.optionLabel}>{p.label}</Text>
                    {selectedPurpose.code === p.code ? (
                      <Check size={18} color={colors.brandTealPressed} />
                    ) : null}
                  </Pressable>
                ))}
          </View>
        </View>
      </Modal>

      <SourceAccountPickerModal
        visible={sourcePickerVisible}
        accounts={accounts}
        selectedAccountId={sourceAccount?.id}
        onSelect={(acc) => setSelectedSourceId(acc.id)}
        onClose={() => setSourcePickerVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  headerSpacer: {
    width: 36,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  recipientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.infoMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.bodyBold,
    color: '#1E7A6D',
  },
  recipientInfo: {
    flex: 1,
    gap: 2,
  },
  recipientName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  recipientSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  nominalBlock: {
    gap: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingBottom: spacing.sm,
  },
  fieldCaption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  nominalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nominalText: {
    ...typography.displayAmount,
    color: colors.textPrimary,
  },
  errorText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
  },
  fieldGroup: {
    gap: spacing.xs + 2,
  },
  sumberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  cardBoxLeft: {
    gap: 2,
  },
  cardBold: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  cardSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  selectValue: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
  },
  noteCounter: {
    ...typography.caption,
    color: colors.textMuted,
    alignSelf: 'flex-end',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  calendarBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtn: {
    flex: 1,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlayBackdrop,
  },
  sheet: {
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  sheetTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  optionLabel: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});
