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

/** The user's accounts only, for screens that don't need promos or e-wallets. */
export function useAccounts() {
  const query = useQuery({
    queryKey: queryKeys.accounts,
    queryFn: () => apiService.getAccounts(),
  });
  return { ...query, accounts: query.data ?? [] };
}

/** Everything the Transaksi tab shows: accounts, dashboard promos and e-wallet balances. */
export function useTransaksiData() {
  const accountsQuery = useAccounts();

  const promosQuery = useQuery({
    queryKey: queryKeys.promos('dashboard'),
    queryFn: () => apiService.getPromos('dashboard'),
  });

  const ewalletsQuery = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });

  return {
    accounts: accountsQuery.accounts,
    promos: promosQuery.data ?? [],
    ewallets: ewalletsQuery.data ?? [],
    isLoading: accountsQuery.isLoading || promosQuery.isLoading || ewalletsQuery.isLoading,
    /** Accounts are what the tab can't do without; promos / e-wallets fail quietly. */
    isAccountsError: accountsQuery.isError && accountsQuery.accounts.length === 0,
    refetchAccounts: accountsQuery.refetch,
  };
}
