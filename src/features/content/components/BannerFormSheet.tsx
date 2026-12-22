import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomSheetModal, PrimaryButton, SettingToggleRow, TextField } from '@/components';
import { colors, spacing, typography } from '@/theme';
import {
  EMPTY_BANNER_FORM,
  type BannerFormErrors,
  type BannerFormValues,
} from '../utils/remoteContent';

interface BannerFormSheetProps {
  visible: boolean;
  /** Values to edit; null adds a new banner. */
  initialValues: BannerFormValues | null;
  isSaving: boolean;
  errors: BannerFormErrors;
  onSubmit: (values: BannerFormValues) => void;
  onClose: () => void;
}

/** Add or edit one banner; validation runs in the parent so the errors stay next to the write. */
export function BannerFormSheet({
  visible,
  initialValues,
  isSaving,
  errors,
  onSubmit,
  onClose,
}: BannerFormSheetProps) {
  // The parent remounts this sheet (key) for every open, so the initial state is the reset.
  const [form, setForm] = useState<BannerFormValues>(initialValues ?? EMPTY_BANNER_FORM);

  const field = (key: Exclude<keyof BannerFormValues, 'active'>) => ({
    value: form[key],
    onChangeText: (text: string) => setForm((prev) => ({ ...prev, [key]: text })),
    errorText: errors[key] ?? null,
    editable: !isSaving,
  });

  return (
    <BottomSheetModal visible={visible} onClose={onClose} avoidKeyboard>
      <Text style={styles.title}>{initialValues ? 'Ubah banner' : 'Tambah banner'}</Text>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.fields}>
        <TextField label="Judul" {...field('title')} />
        <TextField label="Keterangan" {...field('subtitle')} />
        <TextField
          label="Label di gambar"
          helperText="Tampil jika gambar kosong"
          {...field('tag')}
        />
        <TextField label="Periode" helperText="Contoh: 1-31 Des" {...field('periodLabel')} />
        <TextField
          label="Warna latar"
          autoCapitalize="characters"
          helperText="Kode hex, contoh #D8F275"
          {...field('bgColor')}
        />
        <TextField
          label="Alamat gambar (opsional)"
          autoCapitalize="none"
          keyboardType="url"
          helperText="https://… berformat PNG atau WebP"
          {...field('imageUrl')}
        />
        <TextField label="Urutan" keyboardType="number-pad" {...field('order')} />
        <SettingToggleRow
          title="Tampilkan di app"
          value={form.active}
          disabled={isSaving}
          onValueChange={(active) => setForm((prev) => ({ ...prev, active }))}
        />
      </ScrollView>
      <View style={styles.actions}>
        <PrimaryButton
          label={isSaving ? 'Menyimpan…' : 'Simpan banner'}
          disabled={isSaving}
          onPress={() => onSubmit(form)}
        />
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  scroll: {
    maxHeight: 420,
  },
  fields: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  actions: {
    paddingTop: spacing.md,
  },
});
