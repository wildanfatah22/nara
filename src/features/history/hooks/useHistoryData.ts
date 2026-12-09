import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import type { TransactionHistoryFilter } from '@/services/api/types';

export function useTransactionHistory(filter: TransactionHistoryFilter) {
  return useQuery({
    queryKey: queryKeys.history.list(filter),
    queryFn: () => apiService.getTransactionHistory(filter),
  });
}
