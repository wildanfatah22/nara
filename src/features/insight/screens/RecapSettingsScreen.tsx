import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Calendar, Check, ChevronRight } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BottomSheetModal, ScreenHeader, SettingToggleRow } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, spacing, typography } from '@/theme';
import {
  useRecapSettings,
  useUpdateRecapSettingsMutation,
} from '../hooks/useInsightData';

type Props = NativeStackScreenProps<RootStackParamList, 'RecapSettings'>;

const START_DAY_OPTIONS = [1, 15, 25] as const;

export function RecapSettingsScreen({ navigation }: Props) {
  const showToast = useUiStore((s) => s.showToast);
  const { data: settings } = useRecapSettings();
  const updateMutation = useUpdateRecapSettingsMutation();

  const [dayPickerVisible, setDayPickerVisible] = useState(false);

  const currentSettings = settings ?? {
    startDayOfMonth: 1,
    weeklyHighlightEnabled: true,
    monthlyHighlightEnabled: true,
  };

  const handleUpdate = (patch: Partial<typeof currentSettings>) => {
    updateMutation.mutate(
      { ...currentSettings, ...patch },
      {
        onSuccess: () => showToast('Pengaturan rekap diperbarui'),
      }
    );
  };

  const bellTile = (
    <View style={styles.rowIcon}>
      <Bell size={20} color={colors.brandOrangeDark} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Pengaturan" />

      <View style={styles.body}>
        {/* Periode rekap */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Periode rekap</Text>

          <Pressable
            onPress={() => setDayPickerVisible(true)}
            style={({ pressed }) => [styles.rowCard, pressed && styles.pressed]}
          >
            <View style={styles.rowIcon}>
              <Calendar size={20} color={colors.brandOrangeDark} />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowTitle}>Tanggal mulai periode</Text>
              <Text style={styles.rowSub}>
                Mulai tanggal {currentSettings.startDayOfMonth}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        {/* Notifikasi */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifikasi</Text>

          <SettingToggleRow
            icon={bellTile}
            title="Highlight mingguan"
            subtitle="Kategori pengeluaran tertinggi"
            value={currentSettings.weeklyHighlightEnabled}
            onValueChange={(value) => handleUpdate({ weeklyHighlightEnabled: value })}
            disabled={updateMutation.isPending}
            style={styles.toggleRow}
          />

          <SettingToggleRow
            icon={bellTile}
            title="Highlight bulanan"
            subtitle="Analisis periode sebelumnya"
            value={currentSettings.monthlyHighlightEnabled}
            onValueChange={(value) => handleUpdate({ monthlyHighlightEnabled: value })}
            disabled={updateMutation.isPending}
            style={styles.toggleRow}
          />
        </View>
      </View>

      {/* Start Day Picker Sheet */}
      <BottomSheetModal
        visible={dayPickerVisible}
        onClose={() => setDayPickerVisible(false)}
        sheetStyle={styles.sheet}
        extraBottomPadding={0}
      >
        <View style={styles.handle} />
        <Text style={styles.sheetTitle}>Pilih Tanggal Mulai Periode</Text>
        {START_DAY_OPTIONS.map((day) => {
          const selected = currentSettings.startDayOfMonth === day;
          return (
            <Pressable
              key={day}
              onPress={() => {
                setDayPickerVisible(false);
                handleUpdate({ startDayOfMonth: day });
              }}
              style={styles.optionRow}
            >
              <Text style={styles.optionLabel}>Mulai tanggal {day}</Text>
              {selected ? <Check size={18} color={colors.brandTealPressed} /> : null}
            </Pressable>
          );
        })}
      </BottomSheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.xxl,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  toggleRow: {
    paddingVertical: spacing.sm,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.tileOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  rowSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  sheet: {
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
