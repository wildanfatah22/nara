import { Share } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { apiService } from '@/services';
import type { SplitBillCreateRequest, SplitBillRecord } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { formatIDR } from '@/utils/formatters';

function buildSplitBillShareText(record: SplitBillRecord): string {
  return [
    `Patungan ${record.merchantName} (Total ${formatIDR(record.totalAmount)})`,
    ...record.participants
      .filter((participant) => !participant.isSelf)
      .map((participant) => `- ${participant.name}: ${formatIDR(participant.shareAmount)}`),
    `Link bayar: ${record.shareLink}`,
  ].join('\n');
}

/** Creates a split bill and opens the share sheet with the payment summary. */
export function useCreateSplitBill() {
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: (payload: SplitBillCreateRequest) => apiService.createSplitBill(payload),
    onSuccess: async (record) => {
      showToast('Permintaan Split Bill berhasil dibuat');
      // Dismissing the share sheet is not an error.
      await Share.share({ message: buildSplitBillShareText(record) }).catch(() => undefined);
    },
  });
}

export function useScanReceiptMutation() {
  return useMutation({
    mutationFn: (sampleId?: string) => apiService.scanReceiptForSplitBill(sampleId),
  });
}
