import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, QrCode, Send } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { SkeletonShimmer } from '@/components';
import type { CategoryTransactionItem } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { renderCategoryIcon } from '../components/categoryIcons';
import { useCategoryTransactions } from '../hooks/useInsightData';

type Props = NativeStackScreenProps<RootStackParamList, 'CategoryTransactions'>;

type SectionRow =
  | { kind: 'date'; key: string; label: string }
  | { kind: 'tx'; key: string; item: CategoryTransactionItem };

export function CategoryTransactionsScreen({ navigation, route }: Props) {
  const { categoryCode, categoryName, type, period } = route.params;
  const selectedAccountIds = useUiStore((s) => s.selectedInsightAccountIds);

  const query = useCategoryTransactions(period, selectedAccountIds, categoryCode, type);
  const data = query.data;

  const rows: SectionRow[] = useMemo(() => {
    if (!data) return [];
    const grouped: SectionRow[] = [];
    let currentDate = '';
    for (const item of data.items) {
      if (item.dateLabel !== currentDate) {
        currentDate = item.dateLabel;
        grouped.push({ kind: 'date', key: `date_${currentDate}`, label: currentDate });
      }
      grouped.push({ kind: 'tx', key: item.id, item });
    }
    return grouped;
  }, [data]);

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
        <Text style={styles.headerTitle} numberOfLines={1}>
          {data?.categoryName ?? categoryName}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {query.isLoading || !data ? (
        <View style={styles.skeletonWrap}>
          <SkeletonShimmer height={96} borderRadius={radius.lg} />
          <SkeletonShimmer height={64} borderRadius={radius.md} />
          <SkeletonShimmer height={64} borderRadius={radius.md} />
          <SkeletonShimmer height={64} borderRadius={radius.md} />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.key}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.summaryHeader}>
              <View style={styles.summaryLeft}>
                <Text style={styles.periodLabel}>Periode {data.periodLabel}</Text>
                <Text style={styles.totalAmount}>{formatIDR(data.totalAmount)}</Text>
                <Text style={styles.txCount}>Dari {data.transactionCount} transaksi</Text>
              </View>

              <View style={styles.categoryBadge}>
                {renderCategoryIcon(data.iconKey, 24, data.color)}
              </View>
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>Belum ada transaksi pada kategori ini.</Text>
          }
          renderItem={({ item: row }) => {
            if (row.kind === 'date') {
              return <Text style={styles.dateHeading}>{row.label}</Text>;
            }

            const tx = row.item;
            const isQris = tx.methodLabel.toUpperCase() === 'QRIS';
            const isIncome = tx.type === 'INCOME';

            return (
              <View style={styles.txRow}>
                <View style={styles.txIconCircle}>
                  {isQris ? (
                    <QrCode size={18} color={colors.warningAmber} />
                  ) : (
                    <Send size={18} color={colors.brandTealPressed} />
                  )}
                </View>

                <View style={styles.txCenter}>
                  <Text style={styles.txTitle}>{tx.title}</Text>
                  <Text style={styles.txSubtitle} numberOfLines={1}>
                    {tx.subtitle}
                  </Text>
                </View>

                <View style={styles.txRight}>
                  <Text
                    style={[
                      styles.txAmount,
                      isIncome ? styles.incomeAmount : styles.expenseAmount,
                    ]}
                  >
                    {isIncome ? `+${formatIDR(tx.amount)}` : `-${formatIDR(tx.amount)}`}
                  </Text>
                  <Text style={styles.txCatTag}>{tx.categoryName}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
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
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 36,
  },
  skeletonWrap: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    marginBottom: spacing.md,
  },
  summaryLeft: {
    gap: 4,
  },
  periodLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  totalAmount: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  txCount: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  categoryBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateHeading: {
    ...typography.captionMedium,
    color: colors.textSecondary,
    fontWeight: '700',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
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
  txCenter: {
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
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  txAmount: {
    ...typography.bodyBold,
  },
  incomeAmount: {
    color: colors.incomeGreen,
  },
  expenseAmount: {
    color: colors.textPrimary,
  },
  txCatTag: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xxl,
  },
  pressed: {
    opacity: 0.72,
  },
});
