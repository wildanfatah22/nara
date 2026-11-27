import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowUpRight,
  Car,
  ChevronDown,
  ChevronRight,
  Info,
  Utensils,
  Wallet,
} from 'lucide-react-native';
import { SegmentedPillTabs } from '@/components';
import type { FinancialRecapData, RecapType } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatPercentage } from '@/utils/formatters';

interface FinancialRecapCardProps {
  recap: FinancialRecapData;
  activeType: RecapType;
  onChangeType: (type: RecapType) => void;
  onToggleAccountFilter: () => void;
}

const RECAP_TYPE_OPTIONS = [
  { key: 'INCOME', label: 'Pemasukan' },
  { key: 'EXPENSE', label: 'Pengeluaran' },
] as const;

const MAX_BAR_HEIGHT = 110;

function getCategoryIcon(iconKey: string) {
  switch (iconKey) {
    case 'food':
      return <Utensils size={18} color={colors.textPrimary} />;
    case 'transport':
      return <Car size={18} color={colors.textPrimary} />;
    case 'income':
    case 'transfer_in':
      return <Wallet size={18} color={colors.incomeGreen} />;
    default:
      return <ArrowUpRight size={18} color={colors.expenseCoral} />;
  }
}

export function FinancialRecapCard({
  recap,
  activeType,
  onChangeType,
  onToggleAccountFilter,
}: FinancialRecapCardProps) {
  const openComingSoon = useUiStore((s) => s.openComingSoon);

  const maxVal = Math.max(recap.totalIncome, recap.totalExpense, 1);
  const incomeHeight = Math.max(12, Math.round((recap.totalIncome / maxVal) * MAX_BAR_HEIGHT));
  const expenseHeight = Math.max(12, Math.round((recap.totalExpense / maxVal) * MAX_BAR_HEIGHT));

  return (
    <View style={styles.section}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Rekap keuanganmu</Text>
          <Pressable onPress={() => openComingSoon('Info Rekap Keuangan')} hitSlop={8}>
            <Info size={16} color={colors.textSecondary} />
          </Pressable>
        </View>
        <Pressable onPress={() => openComingSoon('Detail Rekap Keuangan')}>
          <Text style={styles.link}>Selengkapnya</Text>
        </Pressable>
      </View>

      <Text style={styles.periodText}>Periode {recap.periodLabel}</Text>

      {/* Main White Card */}
      <View style={styles.card}>
        {/* Account Filter Dropdown */}
        <Pressable
          onPress={onToggleAccountFilter}
          style={({ pressed }) => [styles.filterBtn, pressed && styles.pressed]}
        >
          <View style={styles.filterLeft}>
            <View style={styles.filterDot} />
            <Text style={styles.filterLabel} numberOfLines={1}>
              {recap.accountFilterLabel}
            </Text>
          </View>
          <ChevronDown size={18} color={colors.textSecondary} />
        </Pressable>

        {/* Income vs Expense Metrics */}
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

        {/* 2-Bar Comparison Chart */}
        <View style={styles.chartWrap}>
          <View style={styles.barCol}>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.bar,
                  { height: incomeHeight, backgroundColor: colors.incomeGreen },
                ]}
              />
            </View>
            <Text style={styles.barCaption}>Pemasukan</Text>
          </View>

          <View style={styles.barCol}>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.bar,
                  { height: expenseHeight, backgroundColor: colors.expenseCoral },
                ]}
              />
            </View>
            <Text style={styles.barCaption}>Pengeluaran</Text>
          </View>
        </View>

        {/* Sub-tab Toggle */}
        <SegmentedPillTabs<RecapType>
          options={RECAP_TYPE_OPTIONS}
          value={activeType}
          onChange={onChangeType}
          activeVariant="lime"
        />

        {/* Category Breakdown List */}
        <View style={styles.catList}>
          {recap.categories.map((cat) => (
            <Pressable
              key={cat.code}
              onPress={() => openComingSoon(`Kategori ${cat.name}`)}
              style={({ pressed }) => [styles.catRow, pressed && styles.pressed]}
            >
              <View style={styles.catIcon}>{getCategoryIcon(cat.iconKey)}</View>
              <View style={styles.catInfo}>
                <Text style={styles.catName}>{cat.name}</Text>
                <Text style={styles.catAmount}>{formatIDR(cat.amount)}</Text>
              </View>
              <View style={styles.catRight}>
                <Text style={styles.catPct}>{formatPercentage(cat.percentage)}</Text>
                <ChevronRight size={16} color={colors.textSecondary} />
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  link: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  periodText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  card: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.lg,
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
  },
  filterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  filterDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.surfaceMuted,
  },
  filterLabel: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  },
  selisihLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  selisihValue: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  chartWrap: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 44,
    paddingTop: spacing.xs,
  },
  barCol: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  barTrack: {
    height: MAX_BAR_HEIGHT,
    justifyContent: 'flex-end',
  },
  bar: {
    width: 56,
    borderTopLeftRadius: radius.sm,
    borderTopRightRadius: radius.sm,
  },
  barCaption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  catList: {
    gap: spacing.md,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  catIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
