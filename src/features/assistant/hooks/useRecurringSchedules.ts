import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import type {
  AssistantTransferPayload,
  RecurringScheduleCreateRequest,
} from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';

/** Saved recurring transfer schedules (nara-services currently always returns []). */
export function useRecurringSchedules() {
  return useQuery({
    queryKey: queryKeys.assistant.recurring,
    queryFn: () => apiService.getRecurringSchedules(),
  });
}

export function useRecurringActions() {
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  const refreshSchedules = () =>
    qc.invalidateQueries({ queryKey: queryKeys.assistant.recurring });

  const createRecurring = useMutation({
    mutationFn: (payload: RecurringScheduleCreateRequest) =>
      apiService.createRecurringSchedule(payload),
    onSuccess: async () => {
      await refreshSchedules();
      showToast('Jadwal rutin tersimpan (Pending Approval)');
    },
  });

  const deleteRecurring = useMutation({
    mutationFn: (id: string) => apiService.deleteRecurringSchedule(id),
    onSuccess: async () => {
      await refreshSchedules();
      showToast('Jadwal rutin dihapus');
    },
  });

  const prepareRecurring = useMutation({
    mutationFn: (scheduleId: string): Promise<AssistantTransferPayload> =>
      apiService.prepareRecurringExecution(scheduleId),
  });

  return {
    createRecurring: createRecurring.mutate,
    deleteRecurring: deleteRecurring.mutate,
    prepareRecurringExecution: prepareRecurring.mutate,
    isRecurringActionPending: createRecurring.isPending || prepareRecurring.isPending,
  };
}
