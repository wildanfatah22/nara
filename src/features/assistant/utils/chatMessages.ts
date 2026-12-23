import type { TransferDraft } from '@/app/navigation/types';
import type {
  AssistantChatRequest,
  AssistantChatResponse,
  TransferReceiptData,
} from '@/services/api/types';
import { formatIDR } from '@/utils/formatters';
import { allMenuShortcuts } from './menuShortcuts';
import type { NaraFollowUpChip } from './naraCompanionHelpers';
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
  /** Chips for a reply made on the device (no backend intent to derive them from). */
  followUps?: readonly NaraFollowUpChip[];
  /** When the message was added (ms); shown as the WIB clock above NARA's bubbles. */
  createdAt?: number;
  /** `error`: a failed request; `success`: a transaction started from chat went through. */
  tone?: 'error' | 'success';
  /** The draft card in this reply was executed: it shows as done, without its button. */
  draftDone?: boolean;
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
    createdAt: Date.now(),
    ...(voice ? { isVoice: true, voiceDurationSec: voice.durationSec } : {}),
  };
}

export function toAssistantMessage(response: AssistantChatResponse): ChatMessageItem {
  return {
    id: response.intentId,
    sender: 'ASSISTANT',
    text: response.replyText,
    response,
    createdAt: Date.now(),
  };
}

export function assistantNotice(text: string, retry?: PendingChatRequest): ChatMessageItem {
  return {
    id: nextMessageId('err'),
    sender: 'ASSISTANT',
    text,
    retry,
    tone: 'error',
    createdAt: Date.now(),
  };
}

export function successNotice(text: string): ChatMessageItem {
  return {
    id: nextMessageId('ok'),
    sender: 'ASSISTANT',
    text,
    tone: 'success',
    createdAt: Date.now(),
  };
}

/** NARA's note in the chat after a transaction started there has gone through. */
export function chatSuccessText(draft: TransferDraft, receipt: TransferReceiptData): string {
  const amount = formatIDR(receipt.amount);
  const context = draft.assistantContext;
  const what =
    context?.kind === 'QRIS'
      ? `Pembayaran ${amount} ke ${context.qrisPayload?.merchantName ?? receipt.recipient.accountHolderName}`
      : context?.kind === 'EWALLET'
        ? `Top-up ${context.providerName ?? receipt.recipient.bankName} ${amount}`
        : context?.kind === 'BILL'
          ? `Pembayaran tagihan ${amount}`
          : `Transfer ${amount} ke ${receipt.recipient.accountHolderName}`;
  return `${what} berhasil. Bukti ada di riwayat.`;
}

/** "wrapped" / "kilas balik"; not "rekap", which is a mutation query for the backend. */
const WRAPPED_REQUEST = /\bwrapp?ed\b|kilas balik/i;

/** Wrapped has no backend chat intent, so NARA answers it on the device. */
export function isWrappedRequest(text: string): boolean {
  return WRAPPED_REQUEST.test(text);
}

export function wrappedShortcutReply(): ChatMessageItem {
  return {
    id: nextMessageId('wrapped'),
    sender: 'ASSISTANT',
    text: 'wondr Wrapped kamu sudah siap. Ketuk tombol di bawah untuk membukanya.',
    createdAt: Date.now(),
    followUps: [{ id: 'fu_wrapped', label: 'Buka wondr Wrapped', target: 'WRAPPED' }],
  };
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

/**
 * "menu": the full list of screens NARA can open, answered on the device (no backend intent for
 * it). Shaped like a NAVIGATION reply so the same card and chips render it.
 */
export function menuListReply(): ChatMessageItem {
  const intentId = nextMessageId('menu');
  const replyText =
    'Ini semua menu yang bisa aku bukakan. Pilih salah satu, atau ketik saja yang kamu cari.';
  return {
    id: intentId,
    sender: 'ASSISTANT',
    text: replyText,
    createdAt: Date.now(),
    response: {
      intentId,
      intentType: 'NAVIGATION',
      replyText,
      payload: { kind: 'NAVIGATION', shortcuts: allMenuShortcuts() },
    },
  };
}
