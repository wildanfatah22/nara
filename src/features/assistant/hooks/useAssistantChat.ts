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
import { describeChatFailure } from '../utils/chatErrors';
import { classifyTier0Command, type OptimisticNaraThinking } from '../utils/tier0PreClassifier';
import { formatVoiceErrorFeedback } from '../utils/voiceErrorMapper';

export interface ChatMessageItem {
  id: string;
  sender: 'USER' | 'ASSISTANT';
  text: string;
  isVoice?: boolean;
  voiceDurationSec?: number;
  response?: AssistantChatResponse;
  /** Set on a failed-request notice when resending the same message could succeed. */
  retry?: PendingChatRequest;
}

interface PendingChatRequest {
  request: AssistantChatRequest;
  reaction: OptimisticNaraThinking;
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

const WELCOME_MESSAGE_ID = 'msg_welcome';

const DEFAULT_THINKING_REACTION: OptimisticNaraThinking = {
  mood: 'thinking',
  captionHint: 'NARA sedang berpikir...',
};

const LISTENING_REACTION: OptimisticNaraThinking = {
  mood: 'curious',
  captionHint: 'NARA sedang menyimak rekamanmu...',
};

const VOICE_PLACEHOLDER_TEXT = 'Mengenali ucapan...';
const PREFETCH_STALE_MS = 30 * 1000;

let messageCounter = 0;
/** Unique even when several messages are created in the same millisecond. */
function nextMessageId(prefix: string): string {
  messageCounter += 1;
  return `${prefix}_${Date.now()}_${messageCounter}`;
}

function welcomeMessage(text: string): ChatMessageItem {
  return { id: WELCOME_MESSAGE_ID, sender: 'ASSISTANT', text };
}

function toAssistantMessage(response: AssistantChatResponse): ChatMessageItem {
  return {
    id: response.intentId,
    sender: 'ASSISTANT',
    text: response.replyText,
    response,
  };
}

function assistantNotice(text: string, retry?: PendingChatRequest): ChatMessageItem {
  return { id: nextMessageId('err'), sender: 'ASSISTANT', text, retry };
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
export function useAssistantChat({ welcomeText }: { welcomeText: string }) {
  const [sessionId] = useState(() => `ses_${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessageItem[]>(() => [welcomeMessage(welcomeText)]);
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

  /** Sends one chat request; on failure NARA explains why and, if useful, offers a retry. */
  const runChatRequest = useCallback(
    (pending: PendingChatRequest) => {
      const controller = startRequest(pending.reaction);

      void apiService
        .sendAssistantMessage(pending.request, controller.signal)
        .then((response) => {
          if (!controller.signal.aborted) appendMessages(toAssistantMessage(response));
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const failure = describeChatFailure(err);
          appendMessages(assistantNotice(failure.text, failure.retryable ? pending : undefined));
        })
        .finally(() => finishRequest(controller));
    },
    [appendMessages, finishRequest, startRequest]
  );

  const sendMessage = useCallback(
    (text: string, options?: SendMessageOptions) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const tier0 = classifyTier0Command(trimmed, options?.source ?? 'LOCAL_PARSER');

      appendMessages({
        id: nextMessageId('usr'),
        sender: 'USER',
        text: options?.displayUserText ?? trimmed,
      });

      runChatRequest({
        reaction: tier0.optimisticReaction,
        request: {
          sessionId,
          message: trimmed,
          preferredSourceAccountId: options?.preferredSourceAccountId,
          selectedOptionId: options?.selectedOptionId,
          intentHint: tier0.intentHint,
        },
      });
    },
    [appendMessages, runChatRequest, sessionId]
  );

  /** Resends the request behind a failed notice, replacing the notice with the new attempt. */
  const retryMessage = useCallback(
    (noticeId: string) => {
      const notice = messages.find((msg) => msg.id === noticeId);
      if (!notice?.retry) return;
      setMessages((prev) => prev.filter((msg) => msg.id !== noticeId));
      runChatRequest(notice.retry);
    },
    [messages, runChatRequest]
  );

  const sendVoiceMessage = useCallback(
    (params: SendVoiceParams) => {
      const controller = startRequest(LISTENING_REACTION);
      const voiceMessageId = nextMessageId('usr_voice');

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
    setMessages([welcomeMessage(welcomeText)]);
  }, [welcomeText]);

  return {
    messages,
    isThinking,
    thinkingReaction,
    sendMessage,
    sendVoiceMessage,
    retryMessage,
    resetChat,
  };
}
