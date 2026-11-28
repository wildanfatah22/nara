import { useCallback, useState } from 'react';
import { Share } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services';
import type {
  AssistantChatRequest,
  AssistantChatResponse,
  AssistantPrivacyUpdateRequest,
  AssistantTransferPayload,
  AssistantVoiceRequest,
  RecurringScheduleCreateRequest,
  SplitBillCreateRequest,
} from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { formatIDR } from '@/utils/formatters';

export interface ChatMessageItem {
  id: string;
  sender: 'USER' | 'ASSISTANT';
  text: string;
  isVoice?: boolean;
  voiceDurationSec?: number;
  response?: AssistantChatResponse;
}

const WELCOME_MESSAGE: ChatMessageItem = {
  id: 'msg_welcome',
  sender: 'ASSISTANT',
  text: 'Halo! Saya Sahabat Wondr. Ketik perintah transaksi, split bill, jadwal rutin, atau cek pengeluaran borosmu—saya siapkan semuanya secara aman.',
};

export function useSahabatWondr() {
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);
  const [sessionId] = useState(() => `ses_${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessageItem[]>([WELCOME_MESSAGE]);

  const schedulesQuery = useQuery({
    queryKey: ['assistant', 'recurring'],
    queryFn: () => apiService.getRecurringSchedules(),
  });

  const rewardsQuery = useQuery({
    queryKey: ['assistant', 'rewards'],
    queryFn: () => apiService.getRewardsWallet(),
  });

  const acceptQuestMutation = useMutation({
    mutationFn: (questId: string) => apiService.acceptQuest(questId),
    onSuccess: async (quest) => {
      await qc.invalidateQueries({ queryKey: ['assistant', 'rewards'] });
      showToast(`Quest "${quest.title}" diaktifkan!`);
    },
  });

  const claimQuestMutation = useMutation({
    mutationFn: (questId: string) => apiService.claimQuestReward(questId),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['assistant', 'rewards'] });
      showToast('Selamat! Badge & Voucher berhasil diklaim.');
    },
  });

  const redeemVoucherMutation = useMutation({
    mutationFn: (voucherId: string) => apiService.redeemVoucher(voucherId),
    onSuccess: async (voucher) => {
      await qc.invalidateQueries({ queryKey: ['assistant', 'rewards'] });
      showToast(`${voucher.title} aktif untuk transaksi QRIS!`);
    },
  });

  const updatePinnedBadgesMutation = useMutation({
    mutationFn: (pinnedBadgeIds: string[]) =>
      apiService.updatePinnedBadges(pinnedBadgeIds),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['assistant', 'rewards'] });
      showToast('Pajangan badge profil berhasil diperbarui!');
    },
  });

  const chatMutation = useMutation({
    mutationFn: (payload: AssistantChatRequest) => apiService.sendAssistantMessage(payload),
  });

  const voiceMutation = useMutation({
    mutationFn: (payload: AssistantVoiceRequest) => apiService.sendAssistantVoice(payload),
  });

  const splitBillMutation = useMutation({
    mutationFn: (payload: SplitBillCreateRequest) => apiService.createSplitBill(payload),
    onSuccess: async (record) => {
      showToast('Permintaan Split Bill berhasil dibuat');
      const lines = [
        `Patungan ${record.merchantName} (Total ${formatIDR(record.totalAmount)})`,
        ...record.participants
          .filter((p) => !p.isSelf)
          .map((p) => `- ${p.name}: ${formatIDR(p.shareAmount)}`),
        `Link bayar: ${record.shareLink}`,
      ];
      await Share.share({ message: lines.join('\n') });
    },
  });

  const createRecurringMutation = useMutation({
    mutationFn: (payload: RecurringScheduleCreateRequest) =>
      apiService.createRecurringSchedule(payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['assistant', 'recurring'] });
      showToast('Jadwal rutin tersimpan (Pending Approval)');
    },
  });

  const deleteRecurringMutation = useMutation({
    mutationFn: (id: string) => apiService.deleteRecurringSchedule(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['assistant', 'recurring'] });
      showToast('Jadwal rutin dihapus');
    },
  });

  const prepareRecurringMutation = useMutation({
    mutationFn: (scheduleId: string): Promise<AssistantTransferPayload> =>
      apiService.prepareRecurringExecution(scheduleId),
  });

  const sendMessage = useCallback(
    (
      text: string,
      options?: {
        preferredSourceAccountId?: string;
        selectedOptionId?: string;
        displayUserText?: string;
      }
    ) => {
      const trimmed = text.trim();
      if (!trimmed || chatMutation.isPending || voiceMutation.isPending) return;

      const userMsg: ChatMessageItem = {
        id: `usr_${Date.now()}`,
        sender: 'USER',
        text: options?.displayUserText ?? trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);

      chatMutation.mutate(
        {
          sessionId,
          message: trimmed,
          preferredSourceAccountId: options?.preferredSourceAccountId,
          selectedOptionId: options?.selectedOptionId,
        },
        {
          onSuccess: (response) => {
            const assistantMsg: ChatMessageItem = {
              id: response.intentId,
              sender: 'ASSISTANT',
              text: response.replyText,
              response,
            };
            setMessages((prev) => [...prev, assistantMsg]);
          },
          onError: () => {
            setMessages((prev) => [
              ...prev,
              {
                id: `err_${Date.now()}`,
                sender: 'ASSISTANT',
                text: 'Maaf, asisten sedang sibuk. Silakan coba beberapa saat lagi.',
              },
            ]);
          },
        }
      );
    },
    [chatMutation, sessionId, voiceMutation.isPending]
  );

  const sendVoiceMessage = useCallback(
    (params: {
      audioUri: string;
      durationSec?: number;
      preferredSourceAccountId?: string;
      simulatedTranscript?: string;
    }) => {
      if (chatMutation.isPending || voiceMutation.isPending) return;

      const tempUserId = `usr_voice_${Date.now()}`;
      const optimisticUserMsg: ChatMessageItem = {
        id: tempUserId,
        sender: 'USER',
        text: params.simulatedTranscript?.trim() || 'Mengenali ucapan...',
        isVoice: true,
        voiceDurationSec: params.durationSec,
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);

      voiceMutation.mutate(
        {
          sessionId,
          audioUri: params.audioUri,
          durationSec: params.durationSec,
          preferredSourceAccountId: params.preferredSourceAccountId,
          simulatedTranscript: params.simulatedTranscript,
        },
        {
          onSuccess: ({ transcript, assistant }) => {
            setMessages((prev) => [
              ...prev.map((msg) =>
                msg.id === tempUserId ? { ...msg, text: transcript } : msg
              ),
              {
                id: assistant.intentId,
                sender: 'ASSISTANT',
                text: assistant.replyText,
                response: assistant,
              },
            ]);
          },
          onError: () => {
            setMessages((prev) => [
              ...prev.map((msg) =>
                msg.id === tempUserId
                  ? {
                      ...msg,
                      text:
                        params.simulatedTranscript?.trim() ||
                        'Perintah suara tidak dapat diproses',
                    }
                  : msg
              ),
              {
                id: `err_${Date.now()}`,
                sender: 'ASSISTANT',
                text: 'Maaf, audio perintah suara gagal diproses. Coba rekam ulang beberapa saat lagi.',
              },
            ]);
          },
        }
      );
    },
    [chatMutation.isPending, sessionId, voiceMutation]
  );

  const resetChat = useCallback(() => {
    setMessages([WELCOME_MESSAGE]);
  }, []);

  return {
    messages,
    schedules: schedulesQuery.data ?? [],
    rewardsWallet: rewardsQuery.data,
    isRewardsLoading: rewardsQuery.isLoading,
    isThinking: chatMutation.isPending || voiceMutation.isPending,
    isMutatingAction:
      splitBillMutation.isPending ||
      createRecurringMutation.isPending ||
      prepareRecurringMutation.isPending ||
      acceptQuestMutation.isPending ||
      claimQuestMutation.isPending ||
      redeemVoucherMutation.isPending ||
      updatePinnedBadgesMutation.isPending,
    sendMessage,
    sendVoiceMessage,
    resetChat,
    createSplitBill: splitBillMutation.mutate,
    createRecurring: createRecurringMutation.mutate,
    deleteRecurring: deleteRecurringMutation.mutate,
    prepareRecurringExecution: prepareRecurringMutation.mutate,
    acceptQuest: acceptQuestMutation.mutate,
    claimQuestReward: claimQuestMutation.mutate,
    redeemVoucher: redeemVoucherMutation.mutate,
    updatePinnedBadges: updatePinnedBadgesMutation.mutate,
  };
}

export function useWondrWrapped(period = '2026-11') {
  return useQuery({
    queryKey: ['assistant', 'wrapped', period],
    queryFn: () => apiService.getWondrWrapped(period),
    retry: false,
  });
}

export function useScanReceiptMutation() {
  return useMutation({
    mutationFn: (sampleId?: string) => apiService.scanReceiptForSplitBill(sampleId),
  });
}

export function usePrivacyVault() {
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  const privacyQuery = useQuery({
    queryKey: ['assistant', 'privacy'],
    queryFn: () => apiService.getAssistantPrivacySettings(),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: AssistantPrivacyUpdateRequest) =>
      apiService.updateAssistantPrivacySettings(payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['assistant', 'privacy'] }),
        qc.invalidateQueries({ queryKey: ['assistant', 'wrapped'] }),
      ]);
      showToast('Pengaturan privasi UU PDP diperbarui');
    },
  });

  const clearMemoryMutation = useMutation({
    mutationFn: () => apiService.clearAssistantMemory(),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['assistant', 'privacy'] }),
        qc.invalidateQueries({ queryKey: ['insights', 'highlight'] }),
      ]);
      showToast('Memori & konteks asisten berhasil dibersihkan');
    },
  });

  return {
    privacySettings: privacyQuery.data,
    isLoading: privacyQuery.isLoading,
    isMutating: updateMutation.isPending || clearMemoryMutation.isPending,
    updateConsent: updateMutation.mutate,
    clearMemory: clearMemoryMutation.mutate,
  };
}
