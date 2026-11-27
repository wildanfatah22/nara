import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import type { InsightFeedbackType, RecapType } from '@/services/api/types';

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

export function useFinancialRecap(accountId: string, type: RecapType) {
  return useQuery({
    queryKey: ['insights', 'recap', '2026-11', accountId, type],
    queryFn: () =>
      apiService.getFinancialRecap({
        period: '2026-11',
        accountId,
        type,
      }),
  });
}
