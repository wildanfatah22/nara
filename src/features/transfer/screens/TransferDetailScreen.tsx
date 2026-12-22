import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  XCircle,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import {
  BottomSheetModal,
  CustomNumpad,
  PrimaryButton,
  ScreenHeader,
  SheetHandle,
  SourceAccountPickerModal,
} from '@/components';
import { useAccounts } from '@/features/transaksi/hooks/useTransaksiData';
import type { TransferMethodOption, TransferPurposeOption } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatIDRInput, formatIDRMasked } from '@/utils/formatters';
import { MAX_TRANSFER_NOTE_LENGTH, validateTransferAmount } from '@/utils/validators';
import { useNumpadAmount } from '../hooks/useNumpadAmount';
import { draftFromManualTransfer } from '../utils/transferDraftBuilders';

/** Up to Rp99.999.999.999 per transfer (the backend enforces the real per-method limits). */
const TRANSFER_MAX_AMOUNT_DIGITS = 11;
const DEFAULT_PURPOSE: TransferPurposeOption = { code: 'OTHERS', label: 'Lainnya' };

type Props = NativeStackScreenProps<RootStackParamList, 'TransferDetail'>;

type ActivePicker = 'METHOD' | 'PURPOSE' | null;

export function TransferDetailScreen({ navigation, route }: Props) {
  const { inquiry } = route.params;
  const insets = useSafeAreaInsets();
  const openComingSoon = useUiStore((s) => s.openComingSoon);

  const { accounts } = useAccounts();
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [sourcePickerVisible, setSourcePickerVisible] = useState(false);
  const sourceAccount =
    accounts.find((a) => a.id === selectedSourceId) ?? accounts[0];

  const {
    amount: numericAmount,
    appendDigits,
    backspace,
    clear: clearAmount,
  } = useNumpadAmount({ maxDigits: TRANSFER_MAX_AMOUNT_DIGITS });
  const [isNumpadVisible, setIsNumpadVisible] = useState(true);
  const [hideSourceBalance, setHideSourceBalance] = useState(false);
  // Methods and fees come only from the inquiry (Zero-Hardcode); none means we can't continue.
  const [selectedMethod, setSelectedMethod] = useState<TransferMethodOption | null>(
    inquiry.availableMethods[0] ?? null
  );
  const [selectedPurpose, setSelectedPurpose] = useState<TransferPurposeOption>(
    inquiry.purposes[0] ?? DEFAULT_PURPOSE
  );
  const [note, setNote] = useState('');
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [isNoteFocused, setIsNoteFocused] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  // The note sits last; once the keyboard is up, scroll so the user sees what they type.
  useEffect(() => {
    if (!isNoteFocused) return;
    const sub = Keyboard.addListener('keyboardDidShow', () =>
      scrollRef.current?.scrollToEnd({ animated: true })
    );
    return () => sub.remove();
  }, [isNoteFocused]);

  const sourceBalance = sourceAccount?.effectiveBalance ?? 0;

  const amountValidation = useMemo(
    () => validateTransferAmount(numericAmount, sourceBalance, selectedMethod?.adminFee ?? 0),
    [numericAmount, sourceBalance, selectedMethod?.adminFee]
  );

  const canContinue = amountValidation.valid && selectedMethod !== null;

  const handleContinue = () => {
    if (!sourceAccount || !selectedMethod || !amountValidation.valid) return;
    const draft = draftFromManualTransfer({
      inquiry,
      sourceAccount,
      amount: numericAmount,
      method: selectedMethod,
      purpose: selectedPurpose,
      note,
    });
    navigation.navigate('TransferConfirm', { draft });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Detail transfer" />

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.recipientRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{inquiry.recipient.initials}</Text>
            </View>
            <View style={styles.recipientInfo}>
              <Text style={styles.recipientName} numberOfLines={1}>
                {inquiry.recipient.accountHolderName}
              </Text>
              <Text style={styles.recipientSub}>
                {inquiry.recipient.bankName} {inquiry.recipient.accountNumber}
              </Text>
            </View>
          </View>

          {/* Opens the in-app CustomNumpad, never the OS keyboard. */}
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setIsNumpadVisible(true);
            }}
            style={styles.nominalBlock}
            accessibilityRole="button"
            accessibilityLabel={`Nominal ${formatIDRInput(numericAmount)}`}
          >
            <Text style={styles.fieldCaption}>Nominal</Text>
            <View style={styles.nominalRow}>
              <Text style={[styles.nominalText, numericAmount === 0 && styles.nominalEmpty]}>
                {formatIDRInput(numericAmount)}
              </Text>
              {numericAmount > 0 ? (
                <Pressable onPress={clearAmount} hitSlop={10} accessibilityLabel="Hapus nominal">
                  <XCircle size={20} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
            {numericAmount > 0 && !amountValidation.valid && amountValidation.errorMessage ? (
              <Text style={styles.errorText}>{amountValidation.errorMessage}</Text>
            ) : null}
          </Pressable>

          {/* One filled panel instead of four bordered boxes. */}
          <View style={styles.panel}>
            <Pressable
              onPress={() => setSourcePickerVisible(true)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Pilih sumber dana"
            >
              <View style={styles.rowBody}>
                <Text style={styles.fieldCaption}>Sumber dana</Text>
                <Text style={styles.rowValue}>
                  {sourceAccount?.productName ?? 'TAPLUS BNI'}{' '}
                  <Text style={styles.rowValueSub}>{sourceAccount?.accountNumber ?? ''}</Text>
                </Text>
                <View style={styles.balanceRow}>
                  <Text style={styles.balanceText}>
                    {hideSourceBalance ? formatIDRMasked() : formatIDR(sourceBalance)}
                  </Text>
                  <Pressable
                    onPress={() => setHideSourceBalance((prev) => !prev)}
                    hitSlop={10}
                    accessibilityLabel={hideSourceBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
                  >
                    {hideSourceBalance ? (
                      <EyeOff size={15} color={colors.textSecondary} />
                    ) : (
                      <Eye size={15} color={colors.textSecondary} />
                    )}
                  </Pressable>
                </View>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setIsNumpadVisible(false);
                setActivePicker('METHOD');
              }}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <View style={styles.rowBody}>
                <Text style={styles.fieldCaption}>Metode transfer</Text>
                <Text style={styles.rowValue}>
                  {selectedMethod?.label ?? 'Metode belum tersedia'}
                </Text>
                {selectedMethod === null ? (
                  <Text style={styles.errorText}>
                    Metode transfer untuk rekening ini belum tersedia. Ulangi pengecekan rekening
                    tujuan.
                  </Text>
                ) : null}
              </View>
              <ChevronDown size={18} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setIsNumpadVisible(false);
                setActivePicker('PURPOSE');
              }}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <View style={styles.rowBody}>
                <Text style={styles.fieldCaption}>Tujuan transaksi</Text>
                <Text style={styles.rowValue}>{selectedPurpose.label}</Text>
              </View>
              <ChevronDown size={18} color={colors.textSecondary} />
            </Pressable>

            <View style={styles.row}>
              <View style={styles.rowBody}>
                <View style={styles.noteHeader}>
                  <Text style={styles.fieldCaption}>Catatan</Text>
                  <Text style={styles.noteCounter}>
                    {note.length}/{MAX_TRANSFER_NOTE_LENGTH}
                  </Text>
                </View>
                <TextInput
                  value={note}
                  onFocus={() => {
                    setIsNumpadVisible(false);
                    setIsNoteFocused(true);
                  }}
                  onBlur={() => setIsNoteFocused(false)}
                  onChangeText={(txt) => setNote(txt.slice(0, MAX_TRANSFER_NOTE_LENGTH))}
                  maxLength={MAX_TRANSFER_NOTE_LENGTH}
                  placeholder="Tulis catatan (opsional)"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Catatan"
                  style={styles.noteInput}
                />
              </View>
            </View>
          </View>
        </ScrollView>

        {isNumpadVisible ? (
          <CustomNumpad
            onDigit={appendDigits}
            onBackspace={backspace}
            onDone={() => setIsNumpadVisible(false)}
          />
        ) : (
          <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <Pressable
              onPress={() => openComingSoon('Jadwal Transfer')}
              style={({ pressed }) => [styles.calendarBtn, pressed && styles.pressed]}
              accessibilityLabel="Jadwal transfer"
            >
              <Calendar size={20} color={colors.textPrimary} />
            </Pressable>

            <PrimaryButton
              label="Lanjut"
              disabled={!canContinue}
              onPress={handleContinue}
              style={styles.continueBtn}
            />
          </View>
        )}
      </KeyboardAvoidingView>

      {/* One picker modal for both transfer method and purpose. */}
      <BottomSheetModal
        visible={activePicker !== null}
        onClose={() => setActivePicker(null)}
        sheetStyle={styles.sheet}
        extraBottomPadding={0}
      >
        <SheetHandle style={styles.handle} />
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
                {selectedMethod?.code === m.code ? (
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
      </BottomSheetModal>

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
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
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
    color: colors.tealInk,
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
  },
  fieldCaption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  nominalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  nominalText: {
    ...typography.displayAmount,
    color: colors.textPrimary,
  },
  nominalEmpty: {
    color: colors.textMuted,
  },
  errorText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
  },
  panel: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  rowValue: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  rowValueSub: {
    ...typography.body,
    color: colors.textSecondary,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  balanceText: {
    ...typography.captionMedium,
    color: colors.tealInk,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  noteCounter: {
    ...typography.caption,
    color: colors.textMuted,
  },
  noteInput: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
  calendarBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtn: {
    flex: 1,
  },
  sheet: {
    gap: spacing.xs,
  },
  handle: {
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
  },
  optionLabel: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});
