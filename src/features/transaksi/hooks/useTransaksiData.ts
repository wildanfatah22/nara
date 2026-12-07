import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import type { PromoPlacement } from '@/services/api/types';

/** Promo banners for a placement (public endpoint, works before login). */
export function usePromos(placement: PromoPlacement) {
  return useQuery({
    queryKey: queryKeys.promos(placement),
    queryFn: () => apiService.getPromos(placement),
  });
}

export function useTransaksiData() {
  const accountsQuery = useQuery({
    queryKey: queryKeys.accounts,
    queryFn: () => apiService.getAccounts(),
  });

  const promosQuery = useQuery({
    queryKey: queryKeys.promos('dashboard'),
    queryFn: () => apiService.getPromos('dashboard'),
  });

  const ewalletsQuery = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });

  return {
    accounts: accountsQuery.data ?? [],
    promos: promosQuery.data ?? [],
    ewallets: ewalletsQuery.data ?? [],
    isLoading:
      accountsQuery.isLoading || promosQuery.isLoading || ewalletsQuery.isLoading,
    refetchAll: async () => {
      await Promise.all([
        accountsQuery.refetch(),
        promosQuery.refetch(),
        ewalletsQuery.refetch(),
      ]);
    },
  };
}
