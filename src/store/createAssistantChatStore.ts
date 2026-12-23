import { create } from 'zustand';
import { castDraft } from 'immer';
import { immer } from 'zustand/middleware/immer';
import { describeChatFailure } from '@/features/assistant/utils/chatErrors';
import {
  VOICE_PLACEHOLDER_TEXT,
  applyVoiceFailure,
  assistantNotice,
  isWrappedRequest,
  menuListReply,
  successNotice,
  toAssistantMessage,
  userMessage,
  wrappedShortcutReply,
  type ChatMessageItem,
  type PendingChatRequest,
} from '@/features/assistant/utils/chatMessages';
import { isMenuListRequest } from '@/features/assistant/utils/menuShortcuts';
import {
  classifyTier0Command,
  type OptimisticNaraThinking,
} from '@/features/assistant/utils/tier0PreClassifier';
import { formatVoiceErrorFeedback } from '@/features/assistant/utils/voiceErrorMapper';
import {
  ApiClientError,
  type AssistantChatResponse,
  type AssistantVoiceRequest,
  type WondrApiService,
} from '@/services/api/types';

/** The API calls the chat needs (the real or mock service; a fake in tests). */
export type AssistantChatApi = Pick<
  WondrApiService,
  'sendAssistantMessage' | 'transcribeAssistantVoice' | 'sendAssistantVoice'
>;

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

const DEFAULT_THINKING_REACTION: OptimisticNaraThinking = {
  mood: 'thinking',
  captionHint: 'NARA sedang berpikir...',
};

const LISTENING_REACTION: OptimisticNaraThinking = {
  mood: 'curious',
  captionHint: 'NARA sedang menyimak rekamanmu...',
};

export interface AssistantChatState {
  sessionId: string;
  /** The conversation, without NARA's welcome message (that depends on the mode). */
  messages: ChatMessageItem[];
  isThinking: boolean;
  thinkingReaction: OptimisticNaraThinking;
  /** Returns false (and does nothing) while NARA is still answering. */
  sendMessage: (text: string, options?: SendMessageOptions) => boolean;
  sendVoiceMessage: (params: SendVoiceParams) => boolean;
  retryMessage: (noticeId: string) => void;
  /** Starts a new conversation ("Mulai ulang"). */
  resetChat: () => void;
  /**
   * NARA's note after a transaction started from the chat went through; `intentId` marks the
   * draft card it came from as done.
   */
  appendSuccess: (text: string, intentId?: string) => void;
}

let sessionCounter = 0;

/** Unique per conversation, even when "Mulai ulang" is pressed within the same millisecond. */
function newSessionId(): string {
  sessionCounter += 1;
  return `ses_${Date.now()}_${sessionCounter}`;
}

/** Older backends lack `/voice/transcribe`; fall back to the single-step `/voice`. */
function isUnsupportedEndpoint(err: unknown): boolean {
  return err instanceof ApiClientError && (err.status === 404 || err.status === 501);
}

/**
 * Sahabat Wondr conversation for the current login. Lives outside the screen so the chat is
 * still there after opening a transfer confirmation or another screen; cleared on logout
 * (memory only, never written to disk). Only one request runs at a time.
 */
export function createAssistantChatStore(api: AssistantChatApi) {
  let activeController: AbortController | null = null;

  // immer: chat updates edit the draft (`push`, `splice`, `msg.text = ...`) instead of copying arrays.
  return create<AssistantChatState>()(
    immer((set, get) => {
      const append = (...items: ChatMessageItem[]) =>
        set((state) => {
          state.messages.push(...castDraft(items));
        });

      /** Marks NARA as thinking and returns the controller for this request. */
      const startRequest = (reaction: OptimisticNaraThinking): AbortController => {
        const controller = new AbortController();
        activeController = controller;
        set({ isThinking: true, thinkingReaction: reaction });
        return controller;
      };

      const finishRequest = (controller: AbortController) => {
        if (activeController !== controller) return;
        activeController = null;
        set({ isThinking: false, thinkingReaction: DEFAULT_THINKING_REACTION });
      };

      /** Sends one chat request; on failure NARA explains why and, if useful, offers a retry. */
      const runChatRequest = (pending: PendingChatRequest) => {
        const controller = startRequest(pending.reaction);

        void api
          .sendAssistantMessage(pending.request, controller.signal)
          .then((response) => {
            if (!controller.signal.aborted) append(toAssistantMessage(response));
          })
          .catch((err: unknown) => {
            if (controller.signal.aborted) return;
            const failure = describeChatFailure(err);
            append(assistantNotice(failure.text, failure.retryable ? pending : undefined));
          })
          .finally(() => finishRequest(controller));
      };

      return {
        sessionId: newSessionId(),
        messages: [],
        isThinking: false,
        thinkingReaction: DEFAULT_THINKING_REACTION,

        sendMessage: (text, options) => {
          const trimmed = text.trim();
          if (!trimmed || get().isThinking) return false;

          append(userMessage(options?.displayUserText ?? trimmed));
          if (isWrappedRequest(trimmed)) {
            append(wrappedShortcutReply());
            return true;
          }
          if (isMenuListRequest(trimmed)) {
            append(menuListReply());
            return true;
          }

          const tier0 = classifyTier0Command(trimmed, options?.source ?? 'LOCAL_PARSER');
          runChatRequest({
            reaction: tier0.optimisticReaction,
            request: {
              sessionId: get().sessionId,
              message: trimmed,
              preferredSourceAccountId: options?.preferredSourceAccountId,
              selectedOptionId: options?.selectedOptionId,
              intentHint: tier0.intentHint,
            },
          });
          return true;
        },

        appendSuccess: (text, intentId) => {
          if (intentId) {
            set((state) => {
              const card = state.messages.find((msg) => msg.response?.intentId === intentId);
              if (card) card.draftDone = true;
            });
          }
          append(successNotice(text));
        },

        retryMessage: (noticeId) => {
          const notice = get().messages.find((msg) => msg.id === noticeId);
          if (!notice?.retry || get().isThinking) return;
          set((state) => {
            const index = state.messages.findIndex((msg) => msg.id === noticeId);
            if (index !== -1) state.messages.splice(index, 1);
          });
          runChatRequest(notice.retry);
        },

        sendVoiceMessage: (params) => {
          if (get().isThinking) return false;

          const controller = startRequest(LISTENING_REACTION);
          const { sessionId } = get();
          const voiceMessage = userMessage(
            params.simulatedTranscript?.trim() || VOICE_PLACEHOLDER_TEXT,
            { durationSec: params.durationSec }
          );
          append(voiceMessage);

          const setVoiceText = (text: string) =>
            set((state) => {
              const msg = state.messages.find((item) => item.id === voiceMessage.id);
              if (msg) msg.text = text;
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
              const transcribed = await api.transcribeAssistantVoice(
                voiceRequest,
                controller.signal
              );
              if (controller.signal.aborted) return null;

              transcript = transcribed.transcript.trim();
              setVoiceText(transcript);
              if (isWrappedRequest(transcript)) {
                append(wrappedShortcutReply());
                return null;
              }

              const tier0 = classifyTier0Command(transcript, 'LOCAL_PARSER');
              set({ thinkingReaction: tier0.optimisticReaction });

              return await api.sendAssistantMessage(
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

              const legacy = await api.sendAssistantVoice(voiceRequest, controller.signal);
              if (controller.signal.aborted) return null;
              setVoiceText(legacy.transcript);
              return legacy.assistant;
            }
          };

          void runTwoStepVoice()
            .then((response) => {
              if (response && !controller.signal.aborted) append(toAssistantMessage(response));
            })
            .catch((err: unknown) => {
              if (controller.signal.aborted) return;
              const feedback = formatVoiceErrorFeedback(err, params.simulatedTranscript);
              set((state) => {
                state.messages = castDraft(
                  applyVoiceFailure(state.messages, voiceMessage.id, feedback)
                );
              });
            })
            .finally(() => finishRequest(controller));

          return true;
        },

        resetChat: () => {
          activeController?.abort();
          activeController = null;
          set({
            sessionId: newSessionId(),
            messages: [],
            isThinking: false,
            thinkingReaction: DEFAULT_THINKING_REACTION,
          });
        },
      };
    })
  );
}
