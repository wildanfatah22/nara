import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { transactionStatusColor } from '../utils/transactionStatus';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Info, QrCode, ReceiptText, Send, SlidersHorizontal, Wallet } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { QueryErrorState, SkeletonShimmer, ScreenHeader } from '@/components';
import { ENV } from '@/config/env';
import type { TransactionHistoryItem } from '@/services/api/types';
import { DEFAULT_HISTORY_FILTER, useUiStore } from '@/store/uiStore';
import { colors, interaction, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { getDefaultActivePeriod, getRecentMonthPills } from '@/utils/periodUtils';
import { AboutProofBottomSheet } from '../components/AboutProofBottomSheet';
import { useTransactionHistory } from '../hooks/useHistoryData';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionHistory'>;

const MONTH_PILLS = getRecentMonthPills(getDefaultActivePeriod(ENV.USE_MOCK_API), 6);

type RowEntry =
  | { kind: 'date'; key: string; label: string }
  | { kind: 'item'; key: string; item: TransactionHistoryItem };

function renderMethodIcon(methodLabel: string) {
  switch (methodLabel) {
    case 'QRIS':
      return <QrCode size={18} color={colors.warningAmber} />;
    case 'E-Wallet':
      return <Wallet size={18} color={colors.brandTealPressed} />;
    case 'Transfer':
      return <Send size={18} color={colors.textSecondary} />;
    default:
      return <ReceiptText size={18} color={colors.brandPurple} />;
  }
}

export function TransactionHistoryScreen({ navigation }: Props) {
  const filter = useUiStore((s) => s.transactionHistoryFilter);
  const setFilter = useUiStore((s) => s.setTransactionHistoryFilter);
  const shouldShowHistorySkeleton = useUiStore((s) => s.shouldShowHistorySkeleton);
  const setShouldShowHistorySkeleton = useUiStore((s) => s.setShouldShowHistorySkeleton);

  const [aboutVisible, setAboutVisible] = useState(false);

  const historyQuery = useTransactionHistory(filter);
  const { refreshing, onRefresh } = usePullToRefresh(historyQuery.refetch);

  useEffect(() => {
    if (!shouldShowHistorySkeleton) return;
    const timer = setTimeout(() => {
      setShouldShowHistorySkeleton(false);
    }, 550);
    return () => clearTimeout(timer);
  }, [shouldShowHistorySkeleton, setShouldShowHistorySkeleton]);

  const activeCategoryCount = useMemo(() => {
    let count = 0;
    if (filter.sourceIds.length > 0) count += 1;
    if (filter.periodPreset !== null) count += 1;
    if (filter.methods.length > 0) count += 1;
    if (filter.statuses.length > 0) count += 1;
    return count;
  }, [filter]);

  const rows: RowEntry[] = useMemo(() => {
    const items = historyQuery.data?.items ?? [];
    const grouped: RowEntry[] = [];
    let currentDate = '';
    for (const item of items) {
      if (item.dateGroupLabel !== currentDate) {
        currentDate = item.dateGroupLabel;
        grouped.push({ kind: 'date', key: `date_${currentDate}`, label: currentDate });
      }
      grouped.push({ kind: 'item', key: item.id, item });
    }
    return grouped;
  }, [historyQuery.data]);

  const handleSelectMonth = (monthKey: string) => {
    setFilter({
      ...DEFAULT_HISTORY_FILTER,
      monthKey,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title="Bukti transaksi"
        right={
          <>
            <Pressable
              onPress={() => setAboutVisible(true)}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityLabel="Tentang bukti transaksi"
            >
              <Info size={20} color={colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('TransactionFilter')}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityLabel="Filter transaksi"
            >
              <SlidersHorizontal size={20} color={colors.textPrimary} />
              {activeCategoryCount > 0 ? <View style={styles.filterBadgeDot} /> : null}
            </Pressable>
          </>
        }
      />

      {/* Month Strip or Active Filter Chip */}
      <View style={styles.monthStripWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.monthStrip}
        >
          {MONTH_PILLS.map((m) => {
            const isSelected = activeCategoryCount === 0 && filter.monthKey === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => handleSelectMonth(m.key)}
                style={[styles.monthPill, isSelected && styles.monthPillActive]}
              >
                <Text
                  style={[
                    styles.monthLabel,
                    isSelected ? styles.monthLabelActive : styles.monthLabelInactive,
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {activeCategoryCount > 0 ? (
          <View style={styles.activeFilterBar}>
            <Text style={styles.activeFilterText}>
              Filter aktif: {activeCategoryCount} kategori dipilih
            </Text>
            <Pressable
              onPress={() => {
                setShouldShowHistorySkeleton(true);
                setFilter(DEFAULT_HISTORY_FILTER);
              }}
            >
              <Text style={styles.resetFilterLink}>Reset</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Transaction List / Skeleton */}
      {historyQuery.isLoading || shouldShowHistorySkeleton ? (
        <View style={styles.skeletonWrap}>
          <SkeletonShimmer width="45%" height={18} />
          <SkeletonShimmer height={68} borderRadius={radius.md} />
          <SkeletonShimmer height={68} borderRadius={radius.md} />
          <SkeletonShimmer height={68} borderRadius={radius.md} />
          <SkeletonShimmer height={68} borderRadius={radius.md} />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.key}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.brandOrange]}
              tintColor={colors.brandOrange}
            />
          }
          ListEmptyComponent={
            historyQuery.isError ? (
              <QueryErrorState
                subject="riwayat transaksi"
                onRetry={() => void historyQuery.refetch()}
                isRetrying={historyQuery.isFetching}
              />
            ) : (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Tidak ada transaksi ditemukan</Text>
                <Text style={styles.emptyDesc}>
                  Coba ubah bulan atau kriteria filter untuk melihat riwayat transaksi lainnya.
                </Text>
              </View>
            )
          }
          renderItem={({ item: row }) => {
            if (row.kind === 'date') {
              return <Text style={styles.dateHeader}>{row.label}</Text>;
            }

            const tx = row.item;
            const isIncome = tx.type === 'INCOME';
            const statusColor = transactionStatusColor(tx.status);

            return (
              <Pressable
                onPress={() => navigation.navigate('TransactionDetail', { item: tx })}
                accessibilityRole="button"
                accessibilityLabel={`${tx.title}, ${formatIDR(tx.amount)}, ${tx.statusLabel}`}
                style={({ pressed }) => [styles.txRow, pressed && interaction.pressed]}
              >
                <View style={styles.txIconCircle}>{renderMethodIcon(tx.methodLabel)}</View>

                <View style={styles.txMiddle}>
                  <Text style={styles.txTitle}>{tx.title}</Text>
                  <Text style={styles.txSubtitle} numberOfLines={2}>
                    {tx.subtitle}
                  </Text>
                </View>

                <View style={styles.txRight}>
                  <Text style={[styles.txAmount, isIncome && styles.incomeText]}>
                    {isIncome ? `+${formatIDR(tx.amount)}` : `-${formatIDR(tx.amount)}`}
                  </Text>
                  <Text style={[styles.txStatus, { color: statusColor }]}>{tx.statusLabel}</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <AboutProofBottomSheet visible={aboutVisible} onClose={() => setAboutVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBadgeDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brandOrange,
  },
  monthStripWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
    paddingBottom: spacing.sm,
  },
  monthStrip: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  monthPill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSecondary,
  },
  monthPillActive: {
    backgroundColor: colors.brandLime,
  },
  monthLabel: {
    ...typography.bodyBold,
  },
  monthLabelActive: {
    color: colors.textPrimary,
  },
  monthLabelInactive: {
    color: colors.textSecondary,
    fontWeight: '500',
  },
  activeFilterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    backgroundColor: colors.brandLime,
  },
  activeFilterText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  resetFilterLink: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    textDecorationLine: 'underline',
    fontWeight: '700',
  },
  skeletonWrap: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  dateHeader: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  txIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txMiddle: {
    flex: 1,
    gap: 2,
  },
  txTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  txSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  txAmount: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  incomeText: {
    color: colors.incomeGreen,
  },
  txStatus: {
    ...typography.captionMedium,
    fontWeight: '600',
  },
  emptyBox: {
    paddingVertical: spacing.xxxl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  emptyDesc: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
