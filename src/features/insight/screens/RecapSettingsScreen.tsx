import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Bell, Calendar, Check, ChevronRight } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import {
  useRecapSettings,
  useUpdateRecapSettingsMutation,
} from '../hooks/useInsightData';

type Props = NativeStackScreenProps<RootStackParamList, 'RecapSettings'>;

const START_DAY_OPTIONS = [1, 15, 25] as const;

export function RecapSettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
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
        <Text style={styles.headerTitle}>Pengaturan</Text>
        <View style={styles.headerSpacer} />
      </View>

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

          <View style={styles.rowCard}>
            <View style={styles.rowIcon}>
              <Bell size={20} color={colors.brandOrangeDark} />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowTitle}>Highlight mingguan</Text>
              <Text style={styles.rowSub}>Kategori pengeluaran tertinggi</Text>
            </View>
            <Switch
              value={currentSettings.weeklyHighlightEnabled}
              onValueChange={(val) => handleUpdate({ weeklyHighlightEnabled: val })}
              trackColor={{ false: colors.borderLight, true: colors.brandTeal }}
              thumbColor={colors.bgPrimary}
            />
          </View>

          <View style={styles.rowCard}>
            <View style={styles.rowIcon}>
              <Bell size={20} color={colors.brandOrangeDark} />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowTitle}>Highlight bulanan</Text>
              <Text style={styles.rowSub}>Analisis periode sebelumnya</Text>
            </View>
            <Switch
              value={currentSettings.monthlyHighlightEnabled}
              onValueChange={(val) => handleUpdate({ monthlyHighlightEnabled: val })}
              trackColor={{ false: colors.borderLight, true: colors.brandTeal }}
              thumbColor={colors.bgPrimary}
            />
          </View>
        </View>
      </View>

      {/* Start Day Picker Sheet */}
      <Modal
        visible={dayPickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDayPickerVisible(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setDayPickerVisible(false)}
          />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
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
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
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
