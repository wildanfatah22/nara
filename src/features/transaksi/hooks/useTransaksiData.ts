import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRemoteBanners } from '@/features/content/hooks/useRemoteBanners';
import { toPromoItems } from '@/features/content/utils/remoteContent';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import type { PromoPlacement } from '@/services/api/types';

/**
 * Promo banners for a placement (works before login). Firestore wins once its collection has
 * documents for the placement; until then, or when it fails, the existing promo source is used.
 */
export function usePromos(placement: PromoPlacement) {
  const remote = useRemoteBanners(placement);
  const useRemote = remote.status === 'ready' && remote.documentCount > 0;
  const fallback = useQuery({
    queryKey: queryKeys.promos(placement),
    queryFn: () => apiService.getPromos(placement),
    enabled: !useRemote,
  });
  const remotePromos = useMemo(() => toPromoItems(remote.banners), [remote.banners]);

  return {
    data: useRemote ? remotePromos : (fallback.data ?? []),
    isLoading: !useRemote && fallback.isLoading,
  };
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

  const promosQuery = usePromos('dashboard');

  const ewalletsQuery = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });

  return {
    accounts: accountsQuery.accounts,
    promos: promosQuery.data,
    ewallets: ewalletsQuery.data ?? [],
    isLoading: accountsQuery.isLoading || promosQuery.isLoading || ewalletsQuery.isLoading,
    /** Only accounts are required; promos and e-wallets fail quietly. */
    isAccountsError: accountsQuery.isError && accountsQuery.accounts.length === 0,
    refetchAccounts: accountsQuery.refetch,
    /** E-wallets never loaded (server down or older backend): the section offers a retry. */
    isEwalletsError: ewalletsQuery.isError && !ewalletsQuery.data,
    isEwalletsRefetching: ewalletsQuery.isFetching,
    refetchEwallets: ewalletsQuery.refetch,
  };
}
