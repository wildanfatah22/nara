import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import type {
  InsightFeedbackType,
  InsightHighlightData,
  RecapSettingsData,
  RecapType,
} from '@/services/api/types';

export function useInsightHighlight() {
  return useQuery({
    queryKey: queryKeys.insights.highlight,
    queryFn: () => apiService.getInsightHighlight(),
  });
}

export function useInsightFeedbackMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, feedback }: { id: string; feedback: InsightFeedbackType }) =>
      apiService.submitInsightFeedback(id, { feedback }),
    onSuccess: (updated) => {
      qc.setQueryData<InsightHighlightData>(queryKeys.insights.highlight, (prev) =>
        prev ? { ...prev, userFeedback: updated.userFeedback } : prev
      );
    },
  });
}

export function useFinancialRecap(
  period: string,
  accountIds: string[],
  type: RecapType
) {
  return useQuery({
    queryKey: queryKeys.insights.recap(period, accountIds, type),
    queryFn: () =>
      apiService.getFinancialRecap({
        period,
        accountIds,
        type,
      }),
  });
}

export function useCategoryTransactions(
  period: string,
  accountIds: string[],
  categoryCode: string,
  type: RecapType
) {
  return useQuery({
    queryKey: queryKeys.insights.categoryTx(period, accountIds, categoryCode, type),
    queryFn: () =>
      apiService.getRecapCategoryTransactions({
        period,
        accountIds,
        categoryCode,
        type,
      }),
  });
}

export function useRecapSettings() {
  return useQuery({
    queryKey: queryKeys.insights.settings,
    queryFn: () => apiService.getRecapSettings(),
  });
}

export function useUpdateRecapSettingsMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: RecapSettingsData) => apiService.updateRecapSettings(payload),
    onSuccess: (updated) => {
      qc.setQueryData<RecapSettingsData>(queryKeys.insights.settings, updated);
    },
  });
}
