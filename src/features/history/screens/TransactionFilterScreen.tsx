import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, PrimaryButton } from '@/components';
import type {
  TransactionHistoryFilter,
  TransactionPeriodPreset,
  TransactionStatusType,
} from '@/services/api/types';
import { DEFAULT_HISTORY_FILTER, useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { DateRangePickerModal } from '../components/DateRangePickerModal';
import { useTransactionHistory } from '../hooks/useHistoryData';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionFilter'>;

const PERIOD_OPTIONS: readonly { key: TransactionPeriodPreset; label: string }[] = [
  { key: 'TODAY', label: 'Hari ini' },
  { key: 'LAST_7_DAYS', label: '7 hari terakhir' },
  { key: 'LAST_30_DAYS', label: '30 hari terakhir' },
  { key: 'LAST_3_MONTHS', label: '3 bulan terakhir' },
  { key: 'CUSTOM', label: 'Pilih tanggal' },
] as const;

const METHOD_OPTIONS = [
  'Bayar & Beli',
  'E-Wallet',
  'QRIS',
  'Transfer Luar Negeri',
  'TapCash Top-up',
  'Pencairan Deposito',
  'Transfer',
  'Virtual Account',
  'Reksa Dana',
  'Pembelian Obligasi',
  'Lifestyle',
  'Pembukaan Deposito',
  'Mobile Tunai',
] as const;

const STATUS_OPTIONS: readonly { key: TransactionStatusType; label: string }[] = [
  { key: 'PENDING', label: 'Dalam Proses' },
  { key: 'SUCCESS', label: 'Berhasil' },
  { key: 'FAILED', label: 'Gagal' },
] as const;

function formatDateBox(start: string | null, end: string | null): string {
  if (!start || !end) return '25 - 27 November 2026';
  return `${start} s.d. ${end}`;
}

export function TransactionFilterScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const storedFilter = useUiStore((s) => s.transactionHistoryFilter);
  const setTransactionHistoryFilter = useUiStore(
    (s) => s.setTransactionHistoryFilter
  );
  const setShouldShowHistorySkeleton = useUiStore(
    (s) => s.setShouldShowHistorySkeleton
  );

  const [draft, setDraft] = useState<TransactionHistoryFilter>(storedFilter);
  const [introLoading, setIntroLoading] = useState(true);
  const [calendarVisible, setCalendarVisible] = useState(false);

  const [openSections, setOpenSections] = useState({
    source: true,
    period: false,
    method: false,
    status: false,
  });

  const historyQuery = useTransactionHistory(storedFilter);
  const sources = historyQuery.data?.availableSources ?? [];
  const savingsSources = sources.filter((s) => s.group === 'SAVINGS');
  const cardSources = sources.filter((s) => s.group === 'CREDIT_CARD');

  useEffect(() => {
    const timer = setTimeout(() => setIntroLoading(false), 320);
    return () => clearTimeout(timer);
  }, []);

  const selectedCategoryCount = useMemo(() => {
    let count = 0;
    if (draft.sourceIds.length > 0) count += 1;
    if (draft.periodPreset !== null) count += 1;
    if (draft.methods.length > 0) count += 1;
    if (draft.statuses.length > 0) count += 1;
    return count;
  }, [draft]);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleInArray = <T extends string>(arr: T[], value: T): T[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const handleReset = () => {
    setDraft(DEFAULT_HISTORY_FILTER);
  };

  const handleApply = () => {
    setShouldShowHistorySkeleton(true);
    setTransactionHistoryFilter(draft);
    navigation.goBack();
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
        <Text style={styles.headerTitle}>Filter transaksi</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Filter Status Banner */}
      <View
        style={[
          styles.statusBanner,
          selectedCategoryCount > 0 ? styles.statusBannerActive : styles.statusBannerIdle,
        ]}
      >
        <Text style={styles.statusText}>
          {selectedCategoryCount > 0
            ? `${selectedCategoryCount} kategori dipilih`
            : 'Filter belum aktif'}
        </Text>
        <Pressable onPress={handleReset} hitSlop={8}>
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) + 84 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Sumber dana */}
        <View style={styles.accordion}>
          <Pressable
            onPress={() => toggleSection('source')}
            style={styles.accordionHeader}
          >
            <Text style={styles.accordionTitle}>Sumber dana</Text>
            {openSections.source ? (
              <ChevronUp size={20} color={colors.textPrimary} />
            ) : (
              <ChevronDown size={20} color={colors.textPrimary} />
            )}
          </Pressable>

          {openSections.source ? (
            <View style={styles.accordionBody}>
              <Text style={styles.subGroupTitle}>Tabungan</Text>
              {savingsSources.map((src) => {
                const checked = draft.sourceIds.includes(src.id);
                return (
                  <Pressable
                    key={src.id}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        sourceIds: toggleInArray(prev.sourceIds, src.id),
                      }))
                    }
                    style={styles.checkRow}
                  >
                    <View style={[styles.radioCircle, checked && styles.radioSelected]}>
                      {checked ? <View style={styles.radioInner} /> : null}
                    </View>
                    <View style={styles.sourceInfo}>
                      <Text style={styles.optionTitle}>{src.productName}</Text>
                      <Text style={styles.optionSub}>{src.displayNumber}</Text>
                    </View>
                  </Pressable>
                );
              })}

              <Text style={[styles.subGroupTitle, { marginTop: spacing.md }]}>
                Kartu kredit
              </Text>
              {cardSources.map((src) => {
                const checked = draft.sourceIds.includes(src.id);
                return (
                  <Pressable
                    key={src.id}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        sourceIds: toggleInArray(prev.sourceIds, src.id),
                      }))
                    }
                    style={styles.checkRow}
                  >
                    <View style={[styles.radioCircle, checked && styles.radioSelected]}>
                      {checked ? <View style={styles.radioInner} /> : null}
                    </View>
                    <View style={styles.sourceInfo}>
                      <Text style={styles.optionTitle}>{src.productName}</Text>
                      <Text style={styles.optionSub}>{src.displayNumber}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        {/* 2. Periode transaksi */}
        <View style={styles.accordion}>
          <Pressable
            onPress={() => toggleSection('period')}
            style={styles.accordionHeader}
          >
            <Text style={styles.accordionTitle}>Periode transaksi</Text>
            {openSections.period ? (
              <ChevronUp size={20} color={colors.textPrimary} />
            ) : (
              <ChevronDown size={20} color={colors.textPrimary} />
            )}
          </Pressable>

          {openSections.period ? (
            <View style={styles.accordionBody}>
              {PERIOD_OPTIONS.map((opt) => {
                const selected = draft.periodPreset === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      if (opt.key === 'CUSTOM') {
                        setDraft((prev) => ({ ...prev, periodPreset: 'CUSTOM' }));
                        setCalendarVisible(true);
                      } else {
                        setDraft((prev) => ({
                          ...prev,
                          periodPreset: opt.key,
                          customStartDate: null,
                          customEndDate: null,
                        }));
                      }
                    }}
                    style={styles.checkRow}
                  >
                    <View style={[styles.radioCircle, selected && styles.radioSelected]}>
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>
                    <Text style={styles.optionTitle}>{opt.label}</Text>
                  </Pressable>
                );
              })}

              <Pressable
                onPress={() => {
                  setDraft((prev) => ({ ...prev, periodPreset: 'CUSTOM' }));
                  setCalendarVisible(true);
                }}
                style={styles.dateRangeBox}
              >
                <View style={styles.dateBoxLeft}>
                  <Text style={styles.dateBoxLabel}>Tanggal awal dan akhir</Text>
                  <Text style={styles.dateBoxValue}>
                    {formatDateBox(draft.customStartDate, draft.customEndDate)}
                  </Text>
                </View>
                <Calendar size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* 3. Metode transaksi */}
        <View style={styles.accordion}>
          <Pressable
            onPress={() => toggleSection('method')}
            style={styles.accordionHeader}
          >
            <Text style={styles.accordionTitle}>Metode transaksi</Text>
            {openSections.method ? (
              <ChevronUp size={20} color={colors.textPrimary} />
            ) : (
              <ChevronDown size={20} color={colors.textPrimary} />
            )}
          </Pressable>

          {openSections.method ? (
            <View style={styles.accordionBody}>
              {METHOD_OPTIONS.map((method) => {
                const checked = draft.methods.includes(method);
                return (
                  <Pressable
                    key={method}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        methods: toggleInArray(prev.methods, method),
                      }))
                    }
                    style={styles.checkRow}
                  >
                    <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                      {checked ? (
                        <Check size={13} color={colors.bgPrimary} strokeWidth={3} />
                      ) : null}
                    </View>
                    <Text style={styles.optionTitle}>{method}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        {/* 4. Status transaksi */}
        <View style={styles.accordion}>
          <Pressable
            onPress={() => toggleSection('status')}
            style={styles.accordionHeader}
          >
            <Text style={styles.accordionTitle}>Status transaksi</Text>
            {openSections.status ? (
              <ChevronUp size={20} color={colors.textPrimary} />
            ) : (
              <ChevronDown size={20} color={colors.textPrimary} />
            )}
          </Pressable>

          {openSections.status ? (
            <View style={styles.accordionBody}>
              {STATUS_OPTIONS.map((st) => {
                const checked = draft.statuses.includes(st.key);
                return (
                  <Pressable
                    key={st.key}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        statuses: toggleInArray(prev.statuses, st.key),
                      }))
                    }
                    style={styles.checkRow}
                  >
                    <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                      {checked ? (
                        <Check size={13} color={colors.bgPrimary} strokeWidth={3} />
                      ) : null}
                    </View>
                    <Text style={styles.optionTitle}>{st.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Sticky Footer */}
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <PrimaryButton label="Tampilin" onPress={handleApply} />
      </View>

      <DateRangePickerModal
        visible={calendarVisible}
        initialStartDate={draft.customStartDate}
        initialEndDate={draft.customEndDate}
        onClose={() => setCalendarVisible(false)}
        onSave={(start, end) =>
          setDraft((prev) => ({
            ...prev,
            periodPreset: 'CUSTOM',
            customStartDate: start,
            customEndDate: end,
          }))
        }
      />

      <BrandedLoader visible={introLoading} variant="overlay" />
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
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
  },
  statusBannerIdle: {
    backgroundColor: colors.bgSecondary,
  },
  statusBannerActive: {
    backgroundColor: colors.brandLime,
  },
  statusText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  resetText: {
    ...typography.bodyBold,
    color: colors.brandOrangeDark,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  accordion: {
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
    paddingBottom: spacing.sm,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  accordionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    fontSize: 15,
  },
  accordionBody: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  subGroupTitle: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.textPrimary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.textPrimary,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    borderColor: colors.textPrimary,
    backgroundColor: colors.textPrimary,
  },
  sourceInfo: {
    gap: 1,
  },
  optionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  optionSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  dateRangeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
  },
  dateBoxLeft: {
    gap: 2,
  },
  dateBoxLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  dateBoxValue: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  pressed: {
    opacity: 0.72,
  },
});
