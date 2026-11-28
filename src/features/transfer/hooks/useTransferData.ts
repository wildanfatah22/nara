import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import type {
  AssistantTopupBillExecuteRequest,
  QrisPaymentExecuteRequest,
  RecipientTab,
  SaveRecipientRequest,
  TransferExecuteRequest,
  TransferInquiryRequest,
} from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';

export function useRecipients(tab: RecipientTab, searchQuery: string) {
  return useQuery({
    queryKey: ['transfers', 'recipients', tab, searchQuery],
    queryFn: () => apiService.getRecipients({ tab, q: searchQuery }),
  });
}

export function useSaveRecipientMutation() {
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: (payload: SaveRecipientRequest) => apiService.saveRecipient(payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['transfers', 'recipients'] });
      showToast('Oke! Penerima berhasil disimpan');
    },
  });
}

export function useBanks() {
  return useQuery({
    queryKey: ['transfers', 'banks'],
    queryFn: () => apiService.getBanks(),
  });
}

export function useInquiryMutation() {
  return useMutation({
    mutationFn: (payload: TransferInquiryRequest) => apiService.inquiryTransfer(payload),
  });
}

export function useExecuteTransferMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: TransferExecuteRequest;
      idempotencyKey: string;
    }) => apiService.executeTransfer(payload, idempotencyKey),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['accounts'] }),
        qc.invalidateQueries({ queryKey: ['transfers', 'recipients'] }),
        qc.invalidateQueries({ queryKey: ['insights', 'recap'] }),
        qc.invalidateQueries({ queryKey: ['insights', 'category-tx'] }),
        qc.invalidateQueries({ queryKey: ['transactions', 'history'] }),
        qc.invalidateQueries({ queryKey: ['assistant', 'rewards'] }),
      ]);
    },
  });
}

export function useExecuteAssistantTopupBillMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: AssistantTopupBillExecuteRequest;
      idempotencyKey: string;
    }) => apiService.executeAssistantTopupBill(payload, idempotencyKey),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['accounts'] }),
        qc.invalidateQueries({ queryKey: ['ewallets', 'summary'] }),
        qc.invalidateQueries({ queryKey: ['insights', 'recap'] }),
        qc.invalidateQueries({ queryKey: ['insights', 'category-tx'] }),
        qc.invalidateQueries({ queryKey: ['transactions', 'history'] }),
        qc.invalidateQueries({ queryKey: ['assistant', 'rewards'] }),
      ]);
    },
  });
}

export function useExecuteQrisMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: QrisPaymentExecuteRequest;
      idempotencyKey: string;
    }) => apiService.executeQrisPayment(payload, idempotencyKey),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['accounts'] }),
        qc.invalidateQueries({ queryKey: ['insights', 'recap'] }),
        qc.invalidateQueries({ queryKey: ['insights', 'category-tx'] }),
        qc.invalidateQueries({ queryKey: ['transactions', 'history'] }),
        qc.invalidateQueries({ queryKey: ['assistant', 'rewards'] }),
      ]);
    },
  });
}
