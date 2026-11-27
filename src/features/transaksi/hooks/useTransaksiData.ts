import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/services';

export function useTransaksiData() {
  const accountsQuery = useQuery({
    queryKey: ['accounts'],
    queryFn: () => apiService.getAccounts(),
  });

  const promosQuery = useQuery({
    queryKey: ['promos', 'dashboard'],
    queryFn: () => apiService.getPromos('dashboard'),
  });

  const ewalletsQuery = useQuery({
    queryKey: ['ewallets', 'summary'],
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
