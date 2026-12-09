import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import { useUiStore } from '@/store/uiStore';

/** Read-only RPG profile, quests, badges and vouchers. */
export function useRewardsWallet() {
  return useQuery({
    queryKey: queryKeys.assistant.rewards,
    queryFn: () => apiService.getRewardsWallet(),
  });
}

/** Quest, voucher and badge actions. Each invalidates the rewards wallet on success. */
export function useRewardsActions() {
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  const refreshRewards = () => qc.invalidateQueries({ queryKey: queryKeys.assistant.rewards });

  const acceptQuest = useMutation({
    mutationFn: (questId: string) => apiService.acceptQuest(questId),
    onSuccess: async (quest) => {
      await refreshRewards();
      showToast(`Quest "${quest.title}" diaktifkan!`);
    },
  });

  const claimQuestReward = useMutation({
    mutationFn: (questId: string) => apiService.claimQuestReward(questId),
    onSuccess: async () => {
      await refreshRewards();
      showToast('Selamat! Badge & Voucher berhasil diklaim.');
    },
  });

  const redeemVoucher = useMutation({
    mutationFn: (voucherId: string) => apiService.redeemVoucher(voucherId),
    onSuccess: async (voucher) => {
      await refreshRewards();
      showToast(`${voucher.title} aktif untuk transaksi QRIS!`);
    },
  });

  const updatePinnedBadges = useMutation({
    mutationFn: (pinnedBadgeIds: string[]) => apiService.updatePinnedBadges(pinnedBadgeIds),
    onSuccess: async () => {
      await refreshRewards();
      showToast('Pajangan badge profil berhasil diperbarui!');
    },
  });

  return {
    acceptQuest: acceptQuest.mutate,
    claimQuestReward: claimQuestReward.mutate,
    redeemVoucher: redeemVoucher.mutate,
    updatePinnedBadges: updatePinnedBadges.mutate,
    isQuestActionPending: acceptQuest.isPending || claimQuestReward.isPending,
    isVoucherActionPending: redeemVoucher.isPending,
    isBadgeUpdatePending: updatePinnedBadges.isPending,
  };
}
