import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import type { AssistantPrivacyUpdateRequest } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';

/** AI Privacy Vault (UU PDP consent toggles and memory wipe). */
export function usePrivacyVault() {
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  const privacyQuery = useQuery({
    queryKey: queryKeys.assistant.privacy,
    queryFn: () => apiService.getAssistantPrivacySettings(),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: AssistantPrivacyUpdateRequest) =>
      apiService.updateAssistantPrivacySettings(payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.assistant.privacy }),
        qc.invalidateQueries({ queryKey: queryKeys.assistant.wrappedAll }),
      ]);
      showToast('Pengaturan privasi UU PDP diperbarui');
    },
  });

  const clearMemoryMutation = useMutation({
    mutationFn: () => apiService.clearAssistantMemory(),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.assistant.privacy }),
        qc.invalidateQueries({ queryKey: queryKeys.insights.highlight }),
      ]);
      showToast('Memori & konteks asisten berhasil dibersihkan');
    },
  });

  return {
    privacySettings: privacyQuery.data,
    isLoading: privacyQuery.isLoading,
    isMutating: updateMutation.isPending || clearMemoryMutation.isPending,
    updateConsent: updateMutation.mutate,
    clearMemory: clearMemoryMutation.mutate,
  };
}
