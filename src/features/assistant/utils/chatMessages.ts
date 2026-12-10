import type { AssistantChatRequest, AssistantChatResponse } from '@/services/api/types';
import type { OptimisticNaraThinking } from './tier0PreClassifier';

/** Same limit as the backend's `AssistantChatRequest.message` (@Size max 500). */
export const ASSISTANT_MESSAGE_MAX_LENGTH = 500;

export const VOICE_PLACEHOLDER_TEXT = 'Mengenali ucapan...';
export const WELCOME_MESSAGE_ID = 'msg_welcome';

/** A chat request that can be sent again unchanged. */
export interface PendingChatRequest {
  request: AssistantChatRequest;
  reaction: OptimisticNaraThinking;
}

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

let messageCounter = 0;

/** Unique even when several messages are created in the same millisecond. */
export function nextMessageId(prefix: string): string {
  messageCounter += 1;
  return `${prefix}_${Date.now()}_${messageCounter}`;
}

export function welcomeMessage(text: string): ChatMessageItem {
  return { id: WELCOME_MESSAGE_ID, sender: 'ASSISTANT', text };
}

export function userMessage(text: string, voice?: { durationSec?: number }): ChatMessageItem {
  return {
    id: nextMessageId(voice ? 'usr_voice' : 'usr'),
    sender: 'USER',
    text,
    ...(voice ? { isVoice: true, voiceDurationSec: voice.durationSec } : {}),
  };
}

export function toAssistantMessage(response: AssistantChatResponse): ChatMessageItem {
  return {
    id: response.intentId,
    sender: 'ASSISTANT',
    text: response.replyText,
    response,
  };
}

export function assistantNotice(text: string, retry?: PendingChatRequest): ChatMessageItem {
  return { id: nextMessageId('err'), sender: 'ASSISTANT', text, retry };
}

export function replaceMessageText(
  messages: readonly ChatMessageItem[],
  id: string,
  text: string
): ChatMessageItem[] {
  return messages.map((msg) => (msg.id === id ? { ...msg, text } : msg));
}

/**
 * After a failed voice command: if the bubble still shows "Mengenali ucapan...", replace it
 * with what went wrong (a recognised transcript is kept), then add NARA's explanation.
 */
export function applyVoiceFailure(
  messages: readonly ChatMessageItem[],
  voiceMessageId: string,
  feedback: { userBubbleText: string; assistantReplyText: string }
): ChatMessageItem[] {
  return [
    ...messages.map((msg) =>
      msg.id === voiceMessageId && msg.text === VOICE_PLACEHOLDER_TEXT
        ? { ...msg, text: feedback.userBubbleText }
        : msg
    ),
    assistantNotice(feedback.assistantReplyText),
  ];
}

export function removeMessage(messages: readonly ChatMessageItem[], id: string): ChatMessageItem[] {
  return messages.filter((msg) => msg.id !== id);
}

/** One chat list row: the message plus the layout flags its bubble needs. */
export interface ChatRow {
  item: ChatMessageItem;
  /** First of a run from the same sender (shows NARA's avatar / group spacing). */
  isFirstInGroup: boolean;
  /** Follow-up chips only under the latest message, and not while NARA is replying. */
  showFollowUps: boolean;
}

/**
 * Precomputes per-row flags so the list's `renderItem` doesn't need the whole message array
 * (which would give it a new identity, and re-render every bubble, on each message).
 */
export function buildChatRows(
  messages: readonly ChatMessageItem[],
  isThinking: boolean
): ChatRow[] {
  const lastIndex = messages.length - 1;
  return messages.map((item, index) => ({
    item,
    isFirstInGroup: index === 0 || messages[index - 1]?.sender !== item.sender,
    showFollowUps: index === lastIndex && !isThinking,
  }));
}
