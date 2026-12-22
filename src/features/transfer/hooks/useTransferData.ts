import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { apiService } from '@/services';
import { BALANCE_AFFECTED_KEYS, queryKeys } from '@/services/api/queryKeys';
import type {
  AssistantTopupBillExecuteRequest,
  QrisPaymentExecuteRequest,
  RecipientTab,
  SaveRecipientRequest,
  TransferExecuteRequest,
  TransferInquiryRequest,
} from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';

interface IdempotentRequest<T> {
  payload: T;
  idempotencyKey: string;
}

/** Refreshes every query whose numbers change after money moves, plus any extras. */
function invalidateAfterPayment(
  qc: QueryClient,
  extraKeys: readonly (readonly string[])[] = []
): Promise<void[]> {
  return Promise.all(
    [...BALANCE_AFFECTED_KEYS, ...extraKeys].map((queryKey) =>
      qc.invalidateQueries({ queryKey })
    )
  );
}

export function useRecipients(tab: RecipientTab, searchQuery: string) {
  return useQuery({
    queryKey: queryKeys.transfers.recipients(tab, searchQuery),
    queryFn: () => apiService.getRecipients({ tab, q: searchQuery }),
    // Keep the current list on screen while the next search result loads (no flicker).
    placeholderData: keepPreviousData,
  });
}

export function useSaveRecipientMutation() {
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: (payload: SaveRecipientRequest) => apiService.saveRecipient(payload),
    // SaveRecipientSheet shows the error inline.
    meta: { silentError: true },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.transfers.recipientsAll });
      showToast('Oke! Penerima berhasil disimpan');
    },
  });
}

export function useBanks() {
  return useQuery({
    queryKey: queryKeys.transfers.banks,
    queryFn: () => apiService.getBanks(),
  });
}

export function useInquiryMutation() {
  return useMutation({
    mutationFn: (payload: TransferInquiryRequest) => apiService.inquiryTransfer(payload),
    // The transfer screens show inquiry errors inline.
    meta: { silentError: true },
  });
}

// Execute mutations: the PIN screen renders errors inline (wrong PIN, lock, balance).

export function useExecuteTransferMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: IdempotentRequest<TransferExecuteRequest>) =>
      apiService.executeTransfer(payload, idempotencyKey),
    meta: { silentError: true },
    onSuccess: () => invalidateAfterPayment(qc, [queryKeys.transfers.recipientsAll]),
  });
}

export function useExecuteAssistantTopupBillMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: IdempotentRequest<AssistantTopupBillExecuteRequest>) =>
      apiService.executeAssistantTopupBill(payload, idempotencyKey),
    meta: { silentError: true },
    onSuccess: () => invalidateAfterPayment(qc, [queryKeys.ewalletSummary]),
  });
}

export function useExecuteQrisMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: IdempotentRequest<QrisPaymentExecuteRequest>) =>
      apiService.executeQrisPayment(payload, idempotencyKey),
    meta: { silentError: true },
    onSuccess: () => invalidateAfterPayment(qc),
  });
}
