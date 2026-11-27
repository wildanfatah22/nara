import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components';
import { ApiClientError } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import {
  MAX_RECIPIENT_ALIAS_LENGTH,
  validateRecipientAlias,
} from '@/utils/validators';
import { useSaveRecipientMutation } from '../hooks/useTransferData';

export interface SaveRecipientTarget {
  defaultAlias: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
}

interface SaveRecipientSheetProps {
  target: SaveRecipientTarget | null;
  onClose: () => void;
  onSaved?: () => void;
}

export function SaveRecipientSheet({ target, onClose, onSaved }: SaveRecipientSheetProps) {
  const insets = useSafeAreaInsets();
  const [alias, setAlias] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const saveMutation = useSaveRecipientMutation();

  useEffect(() => {
    if (target) {
      setAlias(target.defaultAlias.slice(0, MAX_RECIPIENT_ALIAS_LENGTH));
      setErrorMsg(null);
    }
  }, [target]);

  const handleSave = () => {
    if (!target) return;
    const validationErr = validateRecipientAlias(alias);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    saveMutation.mutate(
      {
        aliasName: alias.trim(),
        bankCode: target.bankCode,
        accountNumber: target.accountNumber,
      },
      {
        onSuccess: () => {
          onSaved?.();
          onClose();
        },
        onError: (err) => {
          setErrorMsg(
            err instanceof ApiClientError
              ? err.message
              : 'Gagal menyimpan penerima. Coba lagi.'
          );
        },
      }
    );
  };

  return (
    <Modal visible={target !== null} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.sm },
          ]}
        >
          <View style={styles.handle} />
          <Text style={styles.title}>Simpan penerima</Text>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Nama penerima</Text>
              <Text style={styles.counter}>
                {alias.length}/{MAX_RECIPIENT_ALIAS_LENGTH}
              </Text>
            </View>
            <TextInput
              value={alias}
              onChangeText={(txt) => {
                setErrorMsg(null);
                setAlias(txt.slice(0, MAX_RECIPIENT_ALIAS_LENGTH));
              }}
              maxLength={MAX_RECIPIENT_ALIAS_LENGTH}
              placeholder="Masukkan nama penerima"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nomor rekening</Text>
            <View style={styles.readonlyBox}>
              <Text style={styles.readonlyText}>
                {target ? `${target.bankName} · ${target.accountNumber}` : ''}
              </Text>
            </View>
          </View>

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <View style={styles.actions}>
            <PrimaryButton
              label={saveMutation.isPending ? 'Menyimpan...' : 'Simpan'}
              onPress={handleSave}
              disabled={saveMutation.isPending}
            />
            <PrimaryButton label="Batal" variant="secondary" onPress={onClose} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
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
    gap: spacing.lg,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
    alignSelf: 'center',
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  fieldGroup: {
    gap: spacing.xs + 2,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  counter: {
    ...typography.caption,
    color: colors.textMuted,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  readonlyBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  readonlyText: {
    ...typography.bodyBold,
    color: colors.textSecondary,
  },
  errorText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
  },
  actions: {
    gap: spacing.sm,
  },
});
