import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { CustomNumpad, PrimaryButton, ScreenHeader, SourceAccountPickerModal } from '@/components';
import { useAccounts } from '@/features/transaksi/hooks/useTransaksiData';
import type { TransferPurposeOption } from '@/services/api/types';
import { colors, interaction, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { MAX_TRANSFER_NOTE_LENGTH, validateTransferAmount } from '@/utils/validators';
import { useNumpadAmount } from '../hooks/useNumpadAmount';
import { draftFromManualTransfer } from '../utils/transferDraftBuilders';

/** Up to Rp99.999.999.999 per transfer (the backend enforces the real per-method limits). */
const TRANSFER_MAX_AMOUNT_DIGITS = 11;
const DEFAULT_PURPOSE: TransferPurposeOption = { code: 'OTHERS', label: 'Lainnya' };
const QUICK_AMOUNTS = [50_000, 100_000, 200_000, 500_000];

type Props = NativeStackScreenProps<RootStackParamList, 'TransferDetail'>;

/**
 * "Isi nominal": amount and an optional note for a manual transfer. Method, fee and source
 * account are chosen on the confirmation sheet, which also checks the balance.
 */
export function TransferDetailScreen({ navigation, route }: Props) {
  const { inquiry } = route.params;
  const insets = useSafeAreaInsets();
  const { accounts } = useAccounts();
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [isPickingSource, setIsPickingSource] = useState(false);
  const sourceAccount =
    accounts.find((a) => a.id === sourceId) ?? accounts.find((a) => a.isPrimary) ?? accounts[0];

  const { amount, appendDigits, backspace, setAmount } = useNumpadAmount({
    maxDigits: TRANSFER_MAX_AMOUNT_DIGITS,
  });
  const [note, setNote] = useState('');
  const [isNoteFocused, setIsNoteFocused] = useState(false);

  // Methods come only from the inquiry (Zero-Hardcode); none means this bank can't be reached.
  const method = inquiry.availableMethods[0];
  const purpose =
    inquiry.purposes.find((p) => p.code === DEFAULT_PURPOSE.code) ??
    inquiry.purposes[0] ??
    DEFAULT_PURPOSE;
  // The balance is checked on the confirmation sheet, where the source can still change.
  const validation = validateTransferAmount(amount, Number.POSITIVE_INFINITY, 0);
  const canContinue = validation.valid && method !== undefined && sourceAccount !== undefined;

  const handleContinue = () => {
    if (!canContinue || !method || !sourceAccount) return;
    navigation.navigate('TransferConfirm', {
      draft: draftFromManualTransfer({ inquiry, sourceAccount, amount, method, purpose, note }),
    });
  };

  const { recipient } = inquiry;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Isi nominal" align="start" />

      <View style={styles.body}>
        <View style={styles.recipient}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{recipient.initials}</Text>
          </View>
          <View style={styles.recipientText}>
            <Text style={styles.recipientName} numberOfLines={1}>
              {recipient.accountHolderName}
            </Text>
            <Text style={styles.recipientSub} numberOfLines={1}>
              {recipient.bankName} {recipient.accountNumber}
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Ganti penerima"
          >
            <Text style={styles.link}>Ganti</Text>
          </Pressable>
        </View>

        <Text style={styles.caption}>Nominal transfer</Text>
        <View
          style={styles.amountRow}
          accessible
          accessibilityLabel={`Nominal ${formatIDR(amount)}`}
        >
          <Text
            style={[styles.amountText, amount === 0 && styles.amountEmpty]}
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {formatIDR(amount)}
          </Text>
          <View style={styles.cursor} />
        </View>
        <Text style={[styles.hint, amount > 0 && !validation.valid && styles.hintError]}>
          {amount > 0 && validation.errorMessage
            ? validation.errorMessage
            : method
              ? 'Biaya dipilih di langkah berikutnya.'
              : 'Bank tujuan ini belum bisa dipakai transfer.'}
        </Text>

        <View style={styles.sourceRow}>
          <Text style={styles.sourceLabel}>Dari</Text>
          <Text style={styles.sourceValue} numberOfLines={1}>
            {sourceAccount ? `${sourceAccount.productName} ${sourceAccount.accountNumber}` : '-'}
          </Text>
          <Pressable
            onPress={() => setIsPickingSource(true)}
            disabled={accounts.length < 2}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Ganti rekening sumber"
          >
            <Text style={[styles.link, accounts.length < 2 && styles.linkOff]}>Ganti</Text>
          </Pressable>
        </View>

        <View style={styles.chips}>
          {QUICK_AMOUNTS.map((value) => {
            const selected = amount === value;
            return (
              <Pressable
                key={value}
                onPress={() => setAmount(value)}
                style={({ pressed }) => [
                  styles.chip,
                  selected && styles.chipOn,
                  pressed && interaction.pressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text style={styles.chipText}>{`Rp${value / 1000}rb`}</Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          value={note}
          onChangeText={setNote}
          onFocus={() => setIsNoteFocused(true)}
          onBlur={() => setIsNoteFocused(false)}
          maxLength={MAX_TRANSFER_NOTE_LENGTH}
          placeholder="Tambah catatan (opsional)"
          placeholderTextColor={colors.textMuted}
          returnKeyType="done"
          style={styles.noteInput}
          accessibilityLabel="Catatan transfer"
        />
      </View>

      {/* The keyboard takes this space while the note is being typed. */}
      {isNoteFocused ? null : <CustomNumpad onDigit={appendDigits} onBackspace={backspace} />}

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <PrimaryButton label="Lanjut" onPress={handleContinue} disabled={!canContinue} />
      </View>

      <SourceAccountPickerModal
        visible={isPickingSource}
        accounts={accounts}
        selectedAccountId={sourceAccount?.id}
        onSelect={(account) => {
          setSourceId(account.id);
          setIsPickingSource(false);
        }}
        onClose={() => setIsPickingSource(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  body: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  recipient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.bgSecondary,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tileBlue,
  },
  avatarText: {
    ...typography.captionMedium,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  recipientText: {
    flex: 1,
  },
  recipientName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  recipientSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  link: {
    ...typography.captionMedium,
    fontWeight: '700',
    color: colors.brandOrangeDark,
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.lg,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: colors.naraTileTeal,
    paddingVertical: spacing.xs,
  },
  amountText: {
    ...typography.displayAmount,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  amountEmpty: {
    color: colors.textMuted,
  },
  cursor: {
    width: 2,
    height: 32,
    marginLeft: 2,
    backgroundColor: colors.naraTileTeal,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.bgSecondary,
  },
  sourceLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  sourceValue: {
    ...typography.captionMedium,
    flex: 1,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  linkOff: {
    color: colors.textMuted,
  },
  hint: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  hintError: {
    color: colors.expenseCoral,
  },
  chips: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  chipOn: {
    borderColor: colors.naraTileTeal,
    backgroundColor: colors.tileMint,
  },
  chipText: {
    ...typography.captionMedium,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  noteInput: {
    ...typography.body,
    marginTop: spacing.md,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    color: colors.textPrimary,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
});
