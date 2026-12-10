import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { NaraMascot, QueryErrorState, SkeletonShimmer } from '@/components';
import { useAccounts } from '@/features/transaksi/hooks/useTransaksiData';
import type { FinancialRecapCategory, RecapType } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatPeriodMonthYear } from '@/utils/periodUtils';
import { useFinancialRecap, useInsightHighlight } from '../hooks/useInsightData';
import { AccountFilterSheet } from './AccountFilterSheet';
import { FinancialRecapCard } from './FinancialRecapCard';
import { HighlightCard } from './HighlightCard';

interface InsightTabViewProps {
  onOpenHighlightDetail: (insightId: string) => void;
  onOpenRekapDetail: () => void;
  onOpenWrapped?: () => void;
  onOpenCategoryTransactions: (
    category: FinancialRecapCategory,
    type: RecapType
  ) => void;
}

export function InsightTabView({
  onOpenHighlightDetail,
  onOpenRekapDetail,
  onOpenWrapped,
  onOpenCategoryTransactions,
}: InsightTabViewProps) {
  const [recapType, setRecapType] = useState<RecapType>('EXPENSE');
  const [filterVisible, setFilterVisible] = useState(false);

  const selectedAccountIds = useUiStore((s) => s.selectedInsightAccountIds);
  const setSelectedAccountIds = useUiStore((s) => s.setSelectedInsightAccountIds);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);

  const { accounts } = useAccounts();
  const highlightQuery = useInsightHighlight();
  const recapQuery = useFinancialRecap(selectedPeriod, selectedAccountIds, recapType);

  return (
    <View style={styles.container}>
      {onOpenWrapped ? (
        <Pressable
          onPress={onOpenWrapped}
          style={({ pressed }) => [styles.wrappedBanner, pressed && styles.pressed]}
        >
          <View style={styles.wrappedIcon}>
            <NaraMascot variant="head" size={34} backdrop="white" />
          </View>
          <View style={styles.wrappedTextWrap}>
            <Text style={styles.wrappedTitle}>
              wondr Wrapped · {formatPeriodMonthYear(selectedPeriod)}
            </Text>
            <Text style={styles.wrappedSub}>
              Lihat kilas finansial & kartu RPG kamu bulan ini
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textPrimary} />
        </Pressable>
      ) : null}

      {/* Highlight */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Highlight</Text>
        {highlightQuery.data ? (
          <HighlightCard
            highlight={highlightQuery.data}
            onPressDetail={() => onOpenHighlightDetail(highlightQuery.data.id)}
          />
        ) : highlightQuery.isError ? (
          <QueryErrorState
            subject="highlight"
            onRetry={() => void highlightQuery.refetch()}
            isRetrying={highlightQuery.isFetching}
          />
        ) : (
          <SkeletonShimmer height={124} borderRadius={radius.lg} />
        )}
      </View>

      {/* Rekap keuanganmu */}
      {recapQuery.data ? (
        <FinancialRecapCard
          recap={recapQuery.data}
          activeType={recapType}
          onChangeType={setRecapType}
          onOpenAccountFilter={() => setFilterVisible(true)}
          onPressMore={onOpenRekapDetail}
          onPressCategory={(cat) => onOpenCategoryTransactions(cat, recapType)}
        />
      ) : recapQuery.isError ? (
        <QueryErrorState
          subject="rekap keuangan"
          onRetry={() => void recapQuery.refetch()}
          isRetrying={recapQuery.isFetching}
        />
      ) : (
        <SkeletonShimmer height={280} borderRadius={radius.lg} />
      )}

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
  container: {
    gap: spacing.xxl,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  wrappedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.brandLime,
  },
  wrappedIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrappedTextWrap: {
    flex: 1,
    gap: 2,
  },
  wrappedTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  wrappedSub: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.78,
  },
});
