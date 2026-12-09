import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import { queryClient } from '@/utils/queryClient';
import { useAssistantChatStore } from '@/store/assistantChatStore';
import { welcomeMessage, type ChatMessageItem } from '../utils/chatMessages';

export type { ChatMessageItem } from '../utils/chatMessages';
export type { SendMessageOptions, SendVoiceParams } from '@/store/assistantChatStore';

const PREFETCH_STALE_MS = 30 * 1000;

/** Warms the caches the chat screen reads before it finishes opening. */
export function prefetchAssistantContext(): void {
  void queryClient.prefetchQuery({
    queryKey: queryKeys.accounts,
    queryFn: () => apiService.getAccounts(),
    staleTime: PREFETCH_STALE_MS,
  });
  void queryClient.prefetchQuery({
    queryKey: queryKeys.assistant.recurring,
    queryFn: () => apiService.getRecurringSchedules(),
    staleTime: PREFETCH_STALE_MS,
  });
  void queryClient.prefetchQuery({
    queryKey: queryKeys.assistant.rewards,
    queryFn: () => apiService.getRewardsWallet(),
    staleTime: PREFETCH_STALE_MS,
  });
}

/**
 * Sahabat Wondr chat for the screen. The conversation itself lives in `assistantChatStore`, so it
 * survives leaving the screen (e.g. to confirm a transfer) and is cleared on logout. NARA's
 * welcome message is added here because its text depends on what the current mode supports.
 */
export function useAssistantChat({ welcomeText }: { welcomeText: string }) {
  const {
    messages,
    isThinking,
    thinkingReaction,
    sendMessage,
    sendVoiceMessage,
    retryMessage,
    resetChat,
  } = useAssistantChatStore(
    useShallow((state) => ({
      messages: state.messages,
      isThinking: state.isThinking,
      thinkingReaction: state.thinkingReaction,
      sendMessage: state.sendMessage,
      sendVoiceMessage: state.sendVoiceMessage,
      retryMessage: state.retryMessage,
      resetChat: state.resetChat,
    }))
  );

  // Keep the welcome object stable so its memoized bubble doesn't re-render on every message.
  const welcome = useMemo(() => welcomeMessage(welcomeText), [welcomeText]);
  const messagesWithWelcome = useMemo<ChatMessageItem[]>(
    () => [welcome, ...messages],
    [messages, welcome]
  );

  return {
    messages: messagesWithWelcome,
    isThinking,
    thinkingReaction,
    sendMessage,
    sendVoiceMessage,
    retryMessage,
    resetChat,
  };
}
