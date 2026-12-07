import { useCallback, useEffect, useRef, useState } from 'react';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import {
  ApiClientError,
  type AssistantChatRequest,
  type AssistantChatResponse,
  type AssistantVoiceRequest,
} from '@/services/api/types';
import { queryClient } from '@/utils/queryClient';
import { classifyTier0Command, type OptimisticNaraThinking } from '../utils/tier0PreClassifier';
import { formatVoiceErrorFeedback } from '../utils/voiceErrorMapper';

export interface ChatMessageItem {
  id: string;
  sender: 'USER' | 'ASSISTANT';
  text: string;
  isVoice?: boolean;
  voiceDurationSec?: number;
  response?: AssistantChatResponse;
}

export interface SendMessageOptions {
  preferredSourceAccountId?: string;
  selectedOptionId?: string;
  /** Text shown in the user bubble when it differs from what is sent. */
  displayUserText?: string;
  source?: 'QUICK_PROMPT' | 'LOCAL_PARSER';
}

export interface SendVoiceParams {
  audioUri: string;
  durationSec?: number;
  preferredSourceAccountId?: string;
  simulatedTranscript?: string;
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

const LISTENING_REACTION: OptimisticNaraThinking = {
  mood: 'curious',
  captionHint: 'NARA sedang menyimak rekamanmu...',
};

const VOICE_PLACEHOLDER_TEXT = 'Mengenali ucapan...';
const CHAT_FAILURE_TEXT = 'Maaf, asisten sedang sibuk. Silakan coba beberapa saat lagi.';
const PREFETCH_STALE_MS = 30 * 1000;

function toAssistantMessage(response: AssistantChatResponse): ChatMessageItem {
  return {
    id: response.intentId,
    sender: 'ASSISTANT',
    text: response.replyText,
    response,
  };
}

function assistantNotice(text: string): ChatMessageItem {
  return { id: `err_${Date.now()}`, sender: 'ASSISTANT', text };
}

/** Older backends lack `/voice/transcribe`; fall back to the single-step `/voice`. */
function isUnsupportedEndpoint(err: unknown): boolean {
  return err instanceof ApiClientError && (err.status === 404 || err.status === 501);
}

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
 * Sahabat Wondr chat session: message list, text/voice sending and NARA's thinking state.
 * Only one request runs at a time; a new message aborts the previous one.
 */
export function useAssistantChat() {
  const [sessionId] = useState(() => `ses_${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessageItem[]>([WELCOME_MESSAGE]);
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingReaction, setThinkingReaction] =
    useState<OptimisticNaraThinking>(DEFAULT_THINKING_REACTION);

  const activeControllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => activeControllerRef.current?.abort(), []);

  const appendMessages = useCallback((...items: ChatMessageItem[]) => {
    setMessages((prev) => [...prev, ...items]);
  }, []);

  const replaceMessageText = useCallback((id: string, text: string) => {
    setMessages((prev) => prev.map((msg) => (msg.id === id ? { ...msg, text } : msg)));
  }, []);

  /** Aborts any in-flight request and returns a controller for the new one. */
  const startRequest = useCallback((reaction: OptimisticNaraThinking) => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    setThinkingReaction(reaction);
    setIsThinking(true);
    return controller;
  }, []);

  const finishRequest = useCallback((controller: AbortController) => {
    if (activeControllerRef.current !== controller) return;
    activeControllerRef.current = null;
    setIsThinking(false);
    setThinkingReaction(DEFAULT_THINKING_REACTION);
  }, []);

  const sendMessage = useCallback(
    (text: string, options?: SendMessageOptions) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const tier0 = classifyTier0Command(trimmed, options?.source ?? 'LOCAL_PARSER');
      const controller = startRequest(tier0.optimisticReaction);

      appendMessages({
        id: `usr_${Date.now()}`,
        sender: 'USER',
        text: options?.displayUserText ?? trimmed,
      });

      const request: AssistantChatRequest = {
        sessionId,
        message: trimmed,
        preferredSourceAccountId: options?.preferredSourceAccountId,
        selectedOptionId: options?.selectedOptionId,
        intentHint: tier0.intentHint,
      };

      void apiService
        .sendAssistantMessage(request, controller.signal)
        .then((response) => {
          if (!controller.signal.aborted) appendMessages(toAssistantMessage(response));
        })
        .catch(() => {
          if (!controller.signal.aborted) appendMessages(assistantNotice(CHAT_FAILURE_TEXT));
        })
        .finally(() => finishRequest(controller));
    },
    [appendMessages, finishRequest, sessionId, startRequest]
  );

  const sendVoiceMessage = useCallback(
    (params: SendVoiceParams) => {
      const controller = startRequest(LISTENING_REACTION);
      const voiceMessageId = `usr_voice_${Date.now()}`;

      appendMessages({
        id: voiceMessageId,
        sender: 'USER',
        text: params.simulatedTranscript?.trim() || VOICE_PLACEHOLDER_TEXT,
        isVoice: true,
        voiceDurationSec: params.durationSec,
      });

      const voiceRequest: AssistantVoiceRequest = {
        sessionId,
        audioUri: params.audioUri,
        durationSec: params.durationSec,
        preferredSourceAccountId: params.preferredSourceAccountId,
        simulatedTranscript: params.simulatedTranscript,
      };

      /** Step 1 transcribes (fast feedback), step 2 asks the assistant with a Tier-0 hint. */
      const runTwoStepVoice = async (): Promise<AssistantChatResponse | null> => {
        let transcript = '';
        try {
          const transcribed = await apiService.transcribeAssistantVoice(
            voiceRequest,
            controller.signal
          );
          if (controller.signal.aborted) return null;

          transcript = transcribed.transcript.trim();
          replaceMessageText(voiceMessageId, transcript);

          const tier0 = classifyTier0Command(transcript, 'LOCAL_PARSER');
          setThinkingReaction(tier0.optimisticReaction);

          return await apiService.sendAssistantMessage(
            {
              sessionId,
              message: transcript,
              preferredSourceAccountId: params.preferredSourceAccountId,
              intentHint: tier0.intentHint,
            },
            controller.signal
          );
        } catch (err) {
          if (controller.signal.aborted) return null;
          if (!isUnsupportedEndpoint(err) || transcript) throw err;

          const legacy = await apiService.sendAssistantVoice(voiceRequest, controller.signal);
          if (controller.signal.aborted) return null;
          replaceMessageText(voiceMessageId, legacy.transcript);
          return legacy.assistant;
        }
      };

      void runTwoStepVoice()
        .then((response) => {
          if (response && !controller.signal.aborted) appendMessages(toAssistantMessage(response));
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const feedback = formatVoiceErrorFeedback(err, params.simulatedTranscript);
          setMessages((prev) => [
            ...prev.map((msg) =>
              msg.id === voiceMessageId && msg.text === VOICE_PLACEHOLDER_TEXT
                ? { ...msg, text: feedback.userBubbleText }
                : msg
            ),
            assistantNotice(feedback.assistantReplyText),
          ]);
        })
        .finally(() => finishRequest(controller));
    },
    [appendMessages, finishRequest, replaceMessageText, sessionId, startRequest]
  );

  const resetChat = useCallback(() => {
    activeControllerRef.current?.abort();
    activeControllerRef.current = null;
    setIsThinking(false);
    setThinkingReaction(DEFAULT_THINKING_REACTION);
    setMessages([WELCOME_MESSAGE]);
  }, []);

  return {
    messages,
    isThinking,
    thinkingReaction,
    sendMessage,
    sendVoiceMessage,
    resetChat,
  };
}
