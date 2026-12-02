import { useCallback, useEffect, useRef, useState } from 'react';
import { Share } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import {
  ApiClientError,
  type AssistantChatRequest,
  type AssistantChatResponse,
  type AssistantPrivacyUpdateRequest,
  type AssistantTransferPayload,
  type AssistantVoiceRequest,
  type RecurringScheduleCreateRequest,
  type SplitBillCreateRequest,
} from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { formatIDR } from '@/utils/formatters';
import { getDefaultActivePeriod } from '@/utils/periodUtils';
import { queryClient } from '@/utils/queryClient';
import {
  classifyTier0Command,
  type OptimisticNaraThinking,
} from '../utils/tier0PreClassifier';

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

const DEFAULT_THINKING_REACTION: OptimisticNaraThinking = {
  mood: 'thinking',
  captionHint: 'NARA sedang berpikir...',
};

/**
 * Lightweight read-only hook for RPG rewards, badges, and vouchers.
 * Prefer this over useSahabatWondr() in headers/sheets that don't need chat state.
 */
export function useRewardsWallet() {
  return useQuery({
    queryKey: ['assistant', 'rewards'],
    queryFn: () => apiService.getRewardsWallet(),
  });
}

/**
 * Lightweight read-only hook for saved recurring transfer schedules.
 */
export function useRecurringSchedules() {
  return useQuery({
    queryKey: ['assistant', 'recurring'],
    queryFn: () => apiService.getRecurringSchedules(),
  });
}

/**
 * Warms TanStack Query caches before SahabatWondrScreen finishes opening.
 */
export function prefetchAssistantContext(): void {
  void queryClient.prefetchQuery({
    queryKey: ['accounts'],
    queryFn: () => apiService.getAccounts(),
    staleTime: 30 * 1000,
  });
  void queryClient.prefetchQuery({
    queryKey: ['assistant', 'recurring'],
    queryFn: () => apiService.getRecurringSchedules(),
    staleTime: 30 * 1000,
  });
  void queryClient.prefetchQuery({
    queryKey: ['assistant', 'rewards'],
    queryFn: () => apiService.getRewardsWallet(),
    staleTime: 30 * 1000,
  });
}

export function useSahabatWondr() {
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);
  const [sessionId] = useState(() => `ses_${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessageItem[]>([WELCOME_MESSAGE]);
  const [isProcessingChat, setIsProcessingChat] = useState(false);
  const [thinkingReaction, setThinkingReaction] = useState<OptimisticNaraThinking>(
    DEFAULT_THINKING_REACTION
  );

  const activeControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      activeControllerRef.current?.abort();
    };
  }, []);

  const schedulesQuery = useRecurringSchedules();
  const rewardsQuery = useRewardsWallet();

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
        source?: 'QUICK_PROMPT' | 'LOCAL_PARSER';
      }
    ) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      // Cancel any superseded in-flight request cleanly
      activeControllerRef.current?.abort();
      const controller = new AbortController();
      activeControllerRef.current = controller;

      const tier0 = classifyTier0Command(trimmed, options?.source ?? 'LOCAL_PARSER');
      setThinkingReaction(tier0.optimisticReaction);
      setIsProcessingChat(true);

      const userMsg: ChatMessageItem = {
        id: `usr_${Date.now()}`,
        sender: 'USER',
        text: options?.displayUserText ?? trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);

      const requestPayload: AssistantChatRequest = {
        sessionId,
        message: trimmed,
        preferredSourceAccountId: options?.preferredSourceAccountId,
        selectedOptionId: options?.selectedOptionId,
        intentHint: tier0.intentHint,
      };

      void apiService
        .sendAssistantMessage(requestPayload, controller.signal)
        .then((response) => {
          if (controller.signal.aborted) return;
          const assistantMsg: ChatMessageItem = {
            id: response.intentId,
            sender: 'ASSISTANT',
            text: response.replyText,
            response,
          };
          setMessages((prev) => [...prev, assistantMsg]);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setMessages((prev) => [
            ...prev,
            {
              id: `err_${Date.now()}`,
              sender: 'ASSISTANT',
              text: 'Maaf, asisten sedang sibuk. Silakan coba beberapa saat lagi.',
            },
          ]);
        })
        .finally(() => {
          if (activeControllerRef.current === controller) {
            activeControllerRef.current = null;
            setIsProcessingChat(false);
            setThinkingReaction(DEFAULT_THINKING_REACTION);
          }
        });
    },
    [sessionId]
  );

  const sendVoiceMessage = useCallback(
    (params: {
      audioUri: string;
      durationSec?: number;
      preferredSourceAccountId?: string;
      simulatedTranscript?: string;
    }) => {
      activeControllerRef.current?.abort();
      const controller = new AbortController();
      activeControllerRef.current = controller;

      const tempUserId = `usr_voice_${Date.now()}`;
      const optimisticUserMsg: ChatMessageItem = {
        id: tempUserId,
        sender: 'USER',
        text: params.simulatedTranscript?.trim() || 'Mengenali ucapan...',
        isVoice: true,
        voiceDurationSec: params.durationSec,
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);
      setThinkingReaction({
        mood: 'curious',
        captionHint: 'NARA sedang menyimak rekamanmu...',
      });
      setIsProcessingChat(true);

      const voiceRequest: AssistantVoiceRequest = {
        sessionId,
        audioUri: params.audioUri,
        durationSec: params.durationSec,
        preferredSourceAccountId: params.preferredSourceAccountId,
        simulatedTranscript: params.simulatedTranscript,
      };

      const runTwoStepVoice = async () => {
        let transcript = '';
        let assistantResponse: AssistantChatResponse | null = null;

        try {
          // Step 1: Fast STT-only transcribe so user sees transcript immediately
          const transcribed = await apiService.transcribeAssistantVoice(
            voiceRequest,
            controller.signal
          );
          if (controller.signal.aborted) return;

          transcript = transcribed.transcript.trim();
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempUserId ? { ...msg, text: transcript } : msg
            )
          );

          // Local Tier-0 classification updates NARA reaction immediately before Step 2
          const tier0 = classifyTier0Command(transcript, 'LOCAL_PARSER');
          setThinkingReaction(tier0.optimisticReaction);

          // Step 2: Authoritative chat/draft call with Tier-0 intentHint
          assistantResponse = await apiService.sendAssistantMessage(
            {
              sessionId,
              message: transcript,
              preferredSourceAccountId: params.preferredSourceAccountId,
              intentHint: tier0.intentHint,
            },
            controller.signal
          );
        } catch (err) {
          if (controller.signal.aborted) return;

          // Backward-compatible fallback if backend has not deployed /voice/transcribe yet
          const isUnsupportedEndpoint =
            err instanceof ApiClientError &&
            (err.status === 404 || err.status === 501);

          if (isUnsupportedEndpoint && !transcript) {
            const legacy = await apiService.sendAssistantVoice(
              voiceRequest,
              controller.signal
            );
            if (controller.signal.aborted) return;
            transcript = legacy.transcript;
            assistantResponse = legacy.assistant;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === tempUserId ? { ...msg, text: transcript } : msg
              )
            );
          } else {
            throw err;
          }
        }

        if (controller.signal.aborted || !assistantResponse) return;
        const finalAssistant = assistantResponse;
        setMessages((prev) => [
          ...prev,
          {
            id: finalAssistant.intentId,
            sender: 'ASSISTANT',
            text: finalAssistant.replyText,
            response: finalAssistant,
          },
        ]);
      };

      void runTwoStepVoice()
        .catch(() => {
          if (controller.signal.aborted) return;
          setMessages((prev) => [
            ...prev.map((msg) =>
              msg.id === tempUserId && msg.text === 'Mengenali ucapan...'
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
        })
        .finally(() => {
          if (activeControllerRef.current === controller) {
            activeControllerRef.current = null;
            setIsProcessingChat(false);
            setThinkingReaction(DEFAULT_THINKING_REACTION);
          }
        });
    },
    [sessionId]
  );

  const resetChat = useCallback(() => {
    activeControllerRef.current?.abort();
    activeControllerRef.current = null;
    setIsProcessingChat(false);
    setThinkingReaction(DEFAULT_THINKING_REACTION);
    setMessages([WELCOME_MESSAGE]);
  }, []);

  return {
    messages,
    schedules: schedulesQuery.data ?? [],
    rewardsWallet: rewardsQuery.data,
    isRewardsLoading: rewardsQuery.isLoading,
    isThinking: isProcessingChat,
    thinkingReaction,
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

export function useWondrWrapped(period = getDefaultActivePeriod(ENV.USE_MOCK_API)) {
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
