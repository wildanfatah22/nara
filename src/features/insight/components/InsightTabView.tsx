import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SkeletonShimmer } from '@/components';
import { useTransaksiData } from '@/features/transaksi/hooks/useTransaksiData';
import type { FinancialRecapCategory, RecapType } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { useFinancialRecap, useInsightHighlight } from '../hooks/useInsightData';
import { AccountFilterSheet } from './AccountFilterSheet';
import { FinancialRecapCard } from './FinancialRecapCard';
import { HighlightCard } from './HighlightCard';

interface InsightTabViewProps {
  onOpenHighlightDetail: (insightId: string) => void;
  onOpenRekapDetail: () => void;
  onOpenCategoryTransactions: (
    category: FinancialRecapCategory,
    type: RecapType
  ) => void;
}

export function InsightTabView({
  onOpenHighlightDetail,
  onOpenRekapDetail,
  onOpenCategoryTransactions,
}: InsightTabViewProps) {
  const [recapType, setRecapType] = useState<RecapType>('EXPENSE');
  const [filterVisible, setFilterVisible] = useState(false);

  const selectedAccountIds = useUiStore((s) => s.selectedInsightAccountIds);
  const setSelectedAccountIds = useUiStore((s) => s.setSelectedInsightAccountIds);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);

  const { accounts } = useTransaksiData();
  const highlightQuery = useInsightHighlight();
  const recapQuery = useFinancialRecap(selectedPeriod, selectedAccountIds, recapType);

  return (
    <View style={styles.container}>
      {/* Highlight */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Highlight</Text>
        {highlightQuery.data ? (
          <HighlightCard
            highlight={highlightQuery.data}
            onPressDetail={() => onOpenHighlightDetail(highlightQuery.data.id)}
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
});
