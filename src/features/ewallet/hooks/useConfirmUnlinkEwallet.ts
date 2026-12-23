import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import { ApiClientError, type EwalletSummaryItem } from '@/services/api/types';
import { queryKeys } from '@/services/api/queryKeys';
import { useUiStore } from '@/store/uiStore';

/** Asks before disconnecting a linked e-wallet, then refreshes the summary and tells the user. */
export function useConfirmUnlinkEwallet() {
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  return useCallback(
    (wallet: EwalletSummaryItem) =>
      Alert.alert(
        `Putuskan sambungan ${wallet.providerName}?`,
        `Saldo ${wallet.providerName} tidak tampil lagi di wondr dan top-up lewat NARA perlu disambungkan ulang.`,
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Putuskan',
            style: 'destructive',
            onPress: async () => {
              try {
                await apiService.unlinkEwallet(wallet.providerCode);
                await queryClient.invalidateQueries({ queryKey: queryKeys.ewalletSummary });
                showToast(`${wallet.providerName} tidak lagi tersambung.`);
              } catch (err) {
                showToast(
                  err instanceof ApiClientError
                    ? err.message
                    : `Gagal memutus sambungan ${wallet.providerName}. Coba lagi.`,
                  'error'
                );
              }
            },
          },
        ]
      ),
    [queryClient, showToast]
  );
}
