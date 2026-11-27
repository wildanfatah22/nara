import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SkeletonShimmer } from '@/components';
import type { RecapType } from '@/services/api/types';
import { radius, spacing, typography, colors } from '@/theme';
import { useFinancialRecap, useInsightHighlight } from '../hooks/useInsightData';
import { FinancialRecapCard } from './FinancialRecapCard';
import { HighlightCard } from './HighlightCard';

interface InsightTabViewProps {
  onOpenHighlightDetail: (insightId: string) => void;
}

export function InsightTabView({ onOpenHighlightDetail }: InsightTabViewProps) {
  const [accountFilter, setAccountFilter] = useState<'ALL' | 'acc_01'>('ALL');
  const [recapType, setRecapType] = useState<RecapType>('EXPENSE');

  const highlightQuery = useInsightHighlight();
  const recapQuery = useFinancialRecap(accountFilter, recapType);

  const toggleAccountFilter = () => {
    setAccountFilter((prev) => (prev === 'ALL' ? 'acc_01' : 'ALL'));
  };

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
          onToggleAccountFilter={toggleAccountFilter}
        />
      ) : (
        <SkeletonShimmer height={280} borderRadius={radius.lg} />
      )}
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
