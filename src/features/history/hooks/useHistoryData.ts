import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/services';
import type { TransactionHistoryFilter } from '@/services/api/types';

export function useTransactionHistory(filter: TransactionHistoryFilter) {
  return useQuery({
    queryKey: [
      'transactions',
      'history',
      filter.monthKey ?? 'ALL',
      filter.sourceIds.join(','),
      filter.periodPreset ?? 'NONE',
      filter.customStartDate ?? '',
      filter.customEndDate ?? '',
      filter.methods.join(','),
      filter.statuses.join(','),
    ],
    queryFn: () => apiService.getTransactionHistory(filter),
  });
}
