import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Settings,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { QueryErrorState, SegmentedPillTabs, SkeletonShimmer } from '@/components';
import { ENV } from '@/config/env';
import { useAccounts } from '@/features/transaksi/hooks/useTransaksiData';
import type { RecapType } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatPercentage } from '@/utils/formatters';
import { getDefaultActivePeriod, getRecentPeriods } from '@/utils/periodUtils';
import { AccountFilterSheet } from '../components/AccountFilterSheet';
import { DonutChart } from '../components/DonutChart';
import { renderCategoryIcon } from '../components/categoryIcons';
import { useFinancialRecap } from '../hooks/useInsightData';

type Props = NativeStackScreenProps<RootStackParamList, 'RekapDetail'>;

const AVAILABLE_PERIODS = getRecentPeriods(getDefaultActivePeriod(ENV.USE_MOCK_API), 6);

const RECAP_TYPE_OPTIONS = [
  { key: 'INCOME', label: 'Pemasukan' },
  { key: 'EXPENSE', label: 'Pengeluaran' },
] as const;

export function RekapDetailScreen({ navigation }: Props) {
  const [recapType, setRecapType] = useState<RecapType>('EXPENSE');
  const [filterVisible, setFilterVisible] = useState(false);

  const selectedAccountIds = useUiStore((s) => s.selectedInsightAccountIds);
  const setSelectedAccountIds = useUiStore((s) => s.setSelectedInsightAccountIds);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const setSelectedPeriod = useUiStore((s) => s.setSelectedInsightPeriod);

  const { accounts } = useAccounts();
  const recapQuery = useFinancialRecap(selectedPeriod, selectedAccountIds, recapType);

  const periodIdx = AVAILABLE_PERIODS.indexOf(selectedPeriod);
  const canGoPrev = periodIdx > 0;
  const canGoNext = periodIdx >= 0 && periodIdx < AVAILABLE_PERIODS.length - 1;

  const handleShiftPeriod = (delta: -1 | 1) => {
    const nextIdx = periodIdx + delta;
    if (nextIdx >= 0 && nextIdx < AVAILABLE_PERIODS.length) {
      setSelectedPeriod(AVAILABLE_PERIODS[nextIdx]);
    }
  };

  const recap = recapQuery.data;

  return (
    <View style={styles.root}>
      {/* Teal Hero Header */}
      <SafeAreaView style={styles.tealHeader} edges={['top']}>
        <View style={styles.appBar}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityLabel="Kembali"
          >
            <ArrowLeft size={22} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.appBarTitle}>Rekap keuanganmu</Text>
          <Pressable
            onPress={() => navigation.navigate('RecapSettings')}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityLabel="Pengaturan rekap"
          >
            <Settings size={20} color={colors.textPrimary} />
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {recapQuery.isError && !recap ? (
          <QueryErrorState
            subject="rekap keuangan"
            onRetry={() => void recapQuery.refetch()}
            isRetrying={recapQuery.isFetching}
          />
        ) : recapQuery.isLoading || !recap ? (
          <View style={styles.skeletonWrap}>
            <SkeletonShimmer height={48} borderRadius={radius.md} />
            <SkeletonShimmer height={140} borderRadius={radius.lg} />
            <SkeletonShimmer
              width={188}
              height={188}
              borderRadius={94}
              style={styles.donutSkeleton}
            />
            <SkeletonShimmer height={72} borderRadius={radius.md} />
            <SkeletonShimmer height={72} borderRadius={radius.md} />
          </View>
        ) : (
          <>
            {/* Period Switcher */}
            <View style={styles.periodBar}>
              <Pressable
                onPress={() => handleShiftPeriod(-1)}
                disabled={!canGoPrev}
                hitSlop={10}
                style={({ pressed }) => [
                  !canGoPrev && styles.disabledChevron,
                  pressed && styles.pressed,
                ]}
              >
                <ChevronLeft size={20} color={colors.textPrimary} />
              </Pressable>

              <View style={styles.periodCenter}>
                <Text style={styles.periodHeading}>Periode</Text>
                <Text style={styles.periodDates}>{recap.periodLabel}</Text>
              </View>

              <Pressable
                onPress={() => handleShiftPeriod(1)}
                disabled={!canGoNext}
                hitSlop={10}
                style={({ pressed }) => [
                  !canGoNext && styles.disabledChevron,
                  pressed && styles.pressed,
                ]}
              >
                <ChevronRight size={20} color={colors.textPrimary} />
              </Pressable>
            </View>

            {/* Account Filter Dropdown */}
            <Pressable
              onPress={() => setFilterVisible(true)}
              style={({ pressed }) => [styles.filterBtn, pressed && styles.pressed]}
            >
              <Text style={styles.filterLabel}>{recap.accountFilterLabel}</Text>
              <ChevronDown size={18} color={colors.textSecondary} />
            </Pressable>

            {/* Summary Card */}
            <View style={styles.summaryCard}>
              <View style={styles.metricsRow}>
                <View style={styles.metricCol}>
                  <View style={styles.metricLabelRow}>
                    <View style={[styles.squareDot, { backgroundColor: colors.incomeGreen }]} />
                    <Text style={styles.metricLabel}>Pemasukan</Text>
                  </View>
                  <Text style={styles.metricValue}>{formatIDR(recap.totalIncome)}</Text>
                </View>

                <View style={styles.metricCol}>
                  <View style={styles.metricLabelRow}>
                    <View style={[styles.squareDot, { backgroundColor: colors.expenseCoral }]} />
                    <Text style={styles.metricLabel}>Pengeluaran</Text>
                  </View>
                  <Text style={styles.metricValue}>{formatIDR(recap.totalExpense)}</Text>
                </View>
              </View>

              <View style={styles.selisihRow}>
                <Text style={styles.selisihLabel}>Selisih</Text>
                <Text style={styles.selisihValue}>{formatIDR(recap.netDifference)}</Text>
              </View>
            </View>

            {/* Sub-tab Pill Toggle */}
            <SegmentedPillTabs<RecapType>
              options={RECAP_TYPE_OPTIONS}
              value={recapType}
              onChange={setRecapType}
              activeVariant="lime"
            />

            {/* Rincian kategori + Donut Chart */}
            <View style={styles.breakdownSection}>
              <Text style={styles.breakdownTitle}>Rincian kategori</Text>

              <DonutChart categories={recap.categories} />

              {recap.categories.length === 0 ? (
                <Text style={styles.emptyText}>
                  Belum ada transaksi pada periode &amp; rekening yang dipilih.
                </Text>
              ) : (
                <View style={styles.catList}>
                  {recap.categories.map((cat) => (
                    <Pressable
                      key={cat.code}
                      onPress={() =>
                        navigation.navigate('CategoryTransactions', {
                          categoryCode: cat.code,
                          categoryName: cat.name,
                          type: recapType,
                          period: selectedPeriod,
                        })
                      }
                      style={({ pressed }) => [styles.catRow, pressed && styles.pressed]}
                    >
                      <View style={styles.catIcon}>
                        {renderCategoryIcon(cat.iconKey, 20, cat.color)}
                      </View>

                      <View style={styles.catInfo}>
                        <Text style={styles.catName}>{cat.name}</Text>
                        <Text style={styles.catAmount}>{formatIDR(cat.amount)}</Text>
                        <Text style={styles.catTxCount}>
                          Dari {cat.transactionCount} transaksi
                        </Text>
                      </View>

                      <View style={styles.catRight}>
                        <Text style={styles.catPct}>{formatPercentage(cat.percentage)}</Text>
                        <ChevronRight size={18} color={colors.textSecondary} />
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <AccountFilterSheet
        visible={filterVisible}
        accounts={accounts}
        selectedAccountIds={selectedAccountIds}
        onClose={() => setFilterVisible(false)}
        onApply={setSelectedAccountIds}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  tealHeader: {
    backgroundColor: colors.rekapHeaderTeal,
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appBarTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  skeletonWrap: {
    gap: spacing.lg,
  },
  donutSkeleton: {
    alignSelf: 'center',
  },
  periodBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  periodCenter: {
    alignItems: 'center',
    gap: 2,
  },
  periodHeading: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  periodDates: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  disabledChevron: {
    opacity: 0.28,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
  filterLabel: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  summaryCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  metricCol: {
    flex: 1,
    gap: 2,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  squareDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  metricLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  metricValue: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  selisihRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  selisihLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  selisihValue: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  breakdownSection: {
    gap: spacing.lg,
  },
  breakdownTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  catList: {
    gap: spacing.md,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  catIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catInfo: {
    flex: 1,
    gap: 2,
  },
  catName: {
    ...typography.body,
    color: colors.textSecondary,
  },
  catAmount: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  catTxCount: {
    ...typography.caption,
    color: colors.textMuted,
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  catPct: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});
