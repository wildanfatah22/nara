import React, { useEffect, useState } from 'react';
import {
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
import { ArrowLeft, Check, ChevronDown, Contact, Info } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, PrimaryButton, SegmentedPillTabs } from '@/components';
import { ApiClientError, type BankItem } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { validateAccountNumber } from '@/utils/validators';
import { useBanks, useInquiryMutation } from '../hooks/useTransferData';

type Props = NativeStackScreenProps<RootStackParamList, 'NewRecipient'>;

type NewRecipientMode = 'ACCOUNT' | 'PROXY';

const MODE_OPTIONS = [
  { key: 'ACCOUNT', label: 'Rekening' },
  { key: 'PROXY', label: 'No. HP/Email' },
] as const;

export function NewRecipientScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const openComingSoon = useUiStore((s) => s.openComingSoon);

  const [mode, setMode] = useState<NewRecipientMode>('ACCOUNT');
  const [selectedBank, setSelectedBank] = useState<BankItem | null>(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [proxyValue, setProxyValue] = useState('');
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const banksQuery = useBanks();
  const inquiryMutation = useInquiryMutation();
  const banks = banksQuery.data ?? [];

  useEffect(() => {
    if (!selectedBank && banks.length > 0) {
      setSelectedBank(banks[0]);
    }
  }, [banks, selectedBank]);

  const canContinue =
    mode === 'ACCOUNT'
      ? Boolean(selectedBank) && accountNumber.trim().length >= 6
      : proxyValue.trim().length >= 6;

  const handleContinue = () => {
    setErrorMsg(null);
    if (mode === 'ACCOUNT') {
      if (!selectedBank) {
        setErrorMsg('Pilih nama bank tujuan terlebih dahulu.');
        return;
      }
      const err = validateAccountNumber(accountNumber);
      if (err) {
        setErrorMsg(err);
        return;
      }
      inquiryMutation.mutate(
        {
          type: 'ACCOUNT',
          bankCode: selectedBank.bankCode,
          accountNumber: accountNumber.trim(),
          transferMethod: 'BI_FAST',
        },
        {
          onSuccess: (inquiry) => navigation.navigate('TransferDetail', { inquiry }),
          onError: (e) =>
            setErrorMsg(
              e instanceof ApiClientError ? e.message : 'Rekening tujuan tidak ditemukan.'
            ),
        }
      );
      return;
    }

    inquiryMutation.mutate(
      {
        type: 'PROXY',
        proxyValue: proxyValue.trim(),
        transferMethod: 'BI_FAST',
      },
      {
        onSuccess: (inquiry) => navigation.navigate('TransferDetail', { inquiry }),
        onError: (e) =>
          setErrorMsg(
            e instanceof ApiClientError ? e.message : 'Nomor HP atau email tidak ditemukan.'
          ),
      }
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Transfer ke penerima baru</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          <SegmentedPillTabs<NewRecipientMode>
            options={MODE_OPTIONS}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setErrorMsg(null);
            }}
            activeVariant="lime"
          />

          {mode === 'ACCOUNT' ? (
            <View style={styles.form}>
              <Pressable
                onPress={() => setShowBankPicker(true)}
                style={({ pressed }) => [styles.dropdown, pressed && styles.pressed]}
              >
                <View style={styles.dropdownTextWrap}>
                  <Text style={styles.fieldLabel}>Nama bank</Text>
                  <Text style={styles.dropdownValue}>
                    {selectedBank ? selectedBank.bankName : 'Pilih bank tujuan'}
                  </Text>
                </View>
                <ChevronDown size={20} color={colors.textSecondary} />
              </Pressable>

              <View style={styles.inputBox}>
                <Text style={styles.fieldLabel}>Nomor rekening</Text>
                <TextInput
                  value={accountNumber}
                  onChangeText={(t) => {
                    setErrorMsg(null);
                    setAccountNumber(t.replace(/[^\d]/g, ''));
                  }}
                  keyboardType="number-pad"
                  placeholder="Masukkan nomor rekening"
                  placeholderTextColor={colors.textMuted}
                  style={styles.textInput}
                />
              </View>

              <View style={styles.infoBanner}>
                <Info size={18} color={colors.textPrimary} />
                <Text style={styles.infoText}>
                  Kamu juga bisa transfer ke rekening mata uang asing BNI dari sini.
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.form}>
              <View style={styles.proxyInputWrap}>
                <TextInput
                  value={proxyValue}
                  onChangeText={(t) => {
                    setErrorMsg(null);
                    setProxyValue(t);
                  }}
                  placeholder="Nomor HP/email"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.proxyInput}
                />
                <Pressable
                  onPress={() => openComingSoon('Pilih dari Kontak')}
                  hitSlop={8}
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <Contact size={20} color={colors.textPrimary} />
                </Pressable>
              </View>
            </View>
          )}

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
        </ScrollView>

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, spacing.md) },
          ]}
        >
          <PrimaryButton
            label="Lanjut"
            disabled={!canContinue || inquiryMutation.isPending}
            onPress={handleContinue}
          />
        </View>
      </KeyboardAvoidingView>

      {/* Bank Picker Sheet */}
      <Modal
        visible={showBankPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBankPicker(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowBankPicker(false)}
          />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
          >
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Pilih Nama Bank</Text>
            {banks.map((bank) => {
              const selected = selectedBank?.bankCode === bank.bankCode;
              return (
                <Pressable
                  key={bank.bankCode}
                  onPress={() => {
                    setSelectedBank(bank);
                    setShowBankPicker(false);
                  }}
                  style={({ pressed }) => [styles.bankRow, pressed && styles.pressed]}
                >
                  <Text style={styles.bankName}>{bank.bankName}</Text>
                  {selected ? <Check size={18} color={colors.brandTealPressed} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      <BrandedLoader visible={inquiryMutation.isPending} variant="overlay" />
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
  body: {
    padding: spacing.lg,
    gap: spacing.xl,
  },
  form: {
    gap: spacing.md,
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  dropdownTextWrap: {
    flex: 1,
    gap: 2,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  dropdownValue: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  inputBox: {
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: 2,
  },
  textInput: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    paddingVertical: 4,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.infoMint,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  infoText: {
    ...typography.caption,
    color: colors.textPrimary,
    flex: 1,
    lineHeight: 18,
  },
  proxyInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 52,
    gap: spacing.sm,
  },
  proxyInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  errorText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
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
  bankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  bankName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});
