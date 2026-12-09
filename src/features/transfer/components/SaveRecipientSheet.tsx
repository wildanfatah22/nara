import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { BottomSheetModal, PrimaryButton } from '@/components';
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
  const [alias, setAlias] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const saveMutation = useSaveRecipientMutation();

  // Prefill the alias whenever a new recipient is passed in.
  const [prevTarget, setPrevTarget] = useState(target);
  if (target !== prevTarget) {
    setPrevTarget(target);
    if (target) {
      setAlias(target.defaultAlias.slice(0, MAX_RECIPIENT_ALIAS_LENGTH));
      setErrorMsg(null);
    }
  }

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
    <BottomSheetModal
      visible={target !== null}
      onClose={onClose}
      avoidKeyboard
      sheetStyle={styles.sheet}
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
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  sheet: {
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
