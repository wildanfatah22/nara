import { apiService } from '@/services';
import { createAssistantChatStore } from './createAssistantChatStore';

export type { SendMessageOptions, SendVoiceParams } from './createAssistantChatStore';

/** The Sahabat Wondr conversation for the current login (see `createAssistantChatStore`). */
export const useAssistantChatStore = createAssistantChatStore(apiService);

/** Drops the conversation on logout so the next user starts clean. */
export function clearAssistantChat(): void {
  useAssistantChatStore.getState().resetChat();
}
