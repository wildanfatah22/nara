import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import type {
  InsightFeedbackType,
  RecapSettingsData,
  RecapType,
} from '@/services/api/types';

export function useInsightHighlight() {
  return useQuery({
    queryKey: ['insights', 'highlight'],
    queryFn: () => apiService.getInsightHighlight(),
  });
}

export function useInsightFeedbackMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, feedback }: { id: string; feedback: InsightFeedbackType }) =>
      apiService.submitInsightFeedback(id, { feedback }),
    onSuccess: (updated) => {
      qc.setQueryData(['insights', 'highlight'], (prev: unknown) => {
        if (!prev || typeof prev !== 'object') return prev;
        return { ...(prev as Record<string, unknown>), userFeedback: updated.userFeedback };
      });
    },
  });
}

export function useFinancialRecap(
  period: string,
  accountIds: string[],
  type: RecapType
) {
  return useQuery({
    queryKey: ['insights', 'recap', period, accountIds.join(',') || 'ALL', type],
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
    queryKey: [
      'insights',
      'category-tx',
      period,
      accountIds.join(',') || 'ALL',
      categoryCode,
      type,
    ],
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
    queryKey: ['insights', 'settings'],
    queryFn: () => apiService.getRecapSettings(),
  });
}

export function useUpdateRecapSettingsMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: RecapSettingsData) => apiService.updateRecapSettings(payload),
    onSuccess: (updated) => {
      qc.setQueryData(['insights', 'settings'], updated);
    },
  });
}
