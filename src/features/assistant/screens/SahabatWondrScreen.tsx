import React, { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  Platform,
  StyleSheet,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader } from '@/components';
import { FEATURES } from '@/config/features';
import { colors, naraColors, spacing } from '@/theme';
import { ChatBubble } from '../components/chat/ChatBubble';
import { CHAT_PANEL_OVERLAP, ChatHeader } from '../components/chat/ChatHeader';
import { ChatThinkingRow } from '../components/chat/ChatThinkingRow';
import { ChatStarters } from '../components/chat/ChatStarters';
import { RecurringScheduleBanner } from '../components/chat/RecurringScheduleBanner';
import { ChatComposer } from '../components/ChatComposer';
import { ReceiptSplitModal } from '../components/ReceiptSplitModal';
import { VoiceRecorderModal } from '../components/VoiceRecorderModal';
import { useAssistantCardActions } from '../hooks/useAssistantCardActions';
import { useAssistantChat, type ChatMessageItem } from '../hooks/useAssistantChat';
import { useAssistantSuggestions } from '../hooks/useAssistantSuggestions';
import { useRecurringSchedules } from '../hooks/useRecurringSchedules';
import { useRewardsWallet } from '../hooks/useRewards';
import { buildWelcomeText } from '../utils/assistantCapabilities';
import { buildChatRows, type ChatRow } from '../utils/chatMessages';
import { describeAssistantCard, describeChatMessage } from '../utils/chatAccessibility';
import { mapAssistantPayloadToNara } from '../utils/naraStateMapper';

type Props = NativeStackScreenProps<RootStackParamList, 'SahabatWondr'>;

const IDLE_STATUS_TEXT = 'Siap bantu transaksimu';

function findLast(
  messages: ChatMessageItem[],
  sender: ChatMessageItem['sender']
): ChatMessageItem | undefined {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.sender === sender) return messages[i];
  }
  return undefined;
}

/** How long after a message / thinking change the list keeps following new content (cards mount late). */
const FOLLOW_WINDOW_MS = 800;
const rowKey = (row: ChatRow) => row.item.id;

export function SahabatWondrScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatRow>>(null);

  const { capabilities, suggestions, quickPrompts } = useAssistantSuggestions();
  const {
    messages,
    isThinking,
    thinkingReaction,
    sendMessage,
    sendVoiceMessage,
    retryMessage,
    resetChat,
  } = useAssistantChat({ welcomeText: buildWelcomeText(capabilities) });
  const { data: schedules = [] } = useRecurringSchedules();
  const { data: rewardsWallet } = useRewardsWallet();

  const lastUserMessage = useMemo(() => findLast(messages, 'USER'), [messages]);
  const lastUserCommand = lastUserMessage?.text ?? '';
  const lastAssistantMessage = useMemo(() => findLast(messages, 'ASSISTANT'), [messages]);
  useAnnounceNewReply(lastAssistantMessage);

  const {
    cardActions,
    handleFollowUpChip,
    runRecurringSchedule,
    deleteRecurring,
    createSplitBill,
    isActionBusy,
  } = useAssistantCardActions({ sendMessage, lastUserCommand });

  const [voiceModalVisible, setVoiceModalVisible] = useState(false);
  const [receiptModalVisible, setReceiptModalVisible] = useState(false);

  useRunOnce(route.params?.initialPrompt, (prompt) =>
    sendMessage(prompt, { source: 'QUICK_PROMPT' })
  );
  useRunOnce(route.params?.autoStartVoice || undefined, () => setVoiceModalVisible(true));

  const latestReaction = mapAssistantPayloadToNara(lastAssistantMessage?.response?.payload, {
    intentType: lastAssistantMessage?.response?.intentType,
  });
  const headerMood = isThinking ? thinkingReaction.mood : latestReaction.mood;
  const openQuestCount = useMemo(
    () =>
      (rewardsWallet?.quests ?? []).filter(
        (quest) => quest.status !== 'CLAIMED' && quest.status !== 'EXPIRED'
      ).length,
    [rewardsWallet?.quests]
  );
  const headerStatusText = isThinking
    ? thinkingReaction.captionHint
    : lastAssistantMessage?.response
      ? latestReaction.captionHint
      : IDLE_STATUS_TEXT;

  const handleSendFromComposer = useCallback(
    (text: string) => sendMessage(text, { source: 'LOCAL_PARSER' }),
    [sendMessage]
  );
  const handleQuickPrompt = useCallback(
    (prompt: string) => sendMessage(prompt, { source: 'QUICK_PROMPT' }),
    [sendMessage]
  );
  const handleOpenVoice = useCallback(() => setVoiceModalVisible(true), []);
  const handleOpenReceipt = useCallback(() => setReceiptModalVisible(true), []);

  // Follow the conversation only right after it changes (new message, NARA starts/stops
  // thinking), so late layout changes don't yank the list while the user scrolls back.
  const followUntilRef = useRef(0);
  const messageCount = messages.length;
  useEffect(() => {
    followUntilRef.current = Date.now() + FOLLOW_WINDOW_MS;
  }, [messageCount, isThinking]);
  const handleContentSizeChange = useCallback(() => {
    if (Date.now() <= followUntilRef.current) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, []);

  const rows = useMemo(() => buildChatRows(messages, isThinking), [messages, isThinking]);
  const renderBubble = useCallback(
    ({ item: row }: { item: ChatRow }) => (
      <ChatBubble
        item={row.item}
        isFirstInGroup={row.isFirstInGroup}
        showFollowUps={row.showFollowUps}
        suggestions={suggestions}
        cardActions={cardActions}
        liveQuests={rewardsWallet?.quests}
        isActionBusy={isActionBusy}
        onFollowUpChip={handleFollowUpChip}
        onRetry={retryMessage}
      />
    ),
    [
      cardActions,
      handleFollowUpChip,
      isActionBusy,
      retryMessage,
      rewardsWallet?.quests,
      suggestions,
    ]
  );

  const showStarters = !lastUserMessage && !isThinking;
  const listFooter = useMemo(
    () =>
      isThinking ? (
        <ChatThinkingRow reaction={thinkingReaction} />
      ) : showStarters ? (
        <ChatStarters starters={quickPrompts} onSelectStarter={handleQuickPrompt} />
      ) : undefined,
    [handleQuickPrompt, isThinking, quickPrompts, showStarters, thinkingReaction]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ChatHeader
        mood={headerMood}
        statusText={headerStatusText}
        isThinking={isThinking}
        openQuestCount={openQuestCount}
        onBack={() => navigation.goBack()}
        onOpenPrivacy={
          FEATURES.privacyVault ? () => navigation.navigate('PrivacyVault') : undefined
        }
        onOpenProfile={() => navigation.navigate('SahabatProfile')}
        onOpenRewards={() => navigation.navigate('RewardsWallet')}
        onReset={resetChat}
      />

      <KeyboardAvoidingView style={styles.panel} behavior="padding">
        {capabilities.recurringSchedules ? (
          <RecurringScheduleBanner
            schedules={schedules}
            onRun={runRecurringSchedule}
            onDelete={deleteRecurring}
          />
        ) : null}

        <FlatList
          ref={listRef}
          data={rows}
          keyExtractor={rowKey}
          renderItem={renderBubble}
          contentContainerStyle={styles.chatContent}
          onContentSizeChange={handleContentSizeChange}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={12}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          ListFooterComponent={listFooter}
        />

        <ChatComposer
          bottomInset={insets.bottom}
          isBusy={isThinking}
          onSend={handleSendFromComposer}
          onPressVoice={handleOpenVoice}
          onPressReceipt={capabilities.receiptScan ? handleOpenReceipt : undefined}
        />
      </KeyboardAvoidingView>

      <VoiceRecorderModal
        visible={voiceModalVisible}
        onClose={() => setVoiceModalVisible(false)}
        onSubmitVoice={sendVoiceMessage}
      />

      {capabilities.receiptScan ? (
        <ReceiptSplitModal
          visible={receiptModalVisible}
          onClose={() => setReceiptModalVisible(false)}
          onCreateSplitBill={createSplitBill}
          isBusy={isActionBusy}
        />
      ) : null}

      <BrandedLoader visible={isActionBusy} variant="overlay" />
    </SafeAreaView>
  );
}

/**
 * Reads NARA's new replies aloud for screen-reader users (iOS and Android). Messages already on
 * screen when the chat opens (e.g. coming back from the confirm screen) are not re-announced.
 */
function useAnnounceNewReply(message: ChatMessageItem | undefined): void {
  const lastAnnouncedIdRef = useRef(message?.id);

  useEffect(() => {
    if (!message || message.id === lastAnnouncedIdRef.current) return;
    lastAnnouncedIdRef.current = message.id;
    const cardSummary = message.response?.payload
      ? describeAssistantCard(message.response.payload)
      : null;
    AccessibilityInfo.announceForAccessibility(
      [describeChatMessage(message), cardSummary].filter(Boolean).join(' ')
    );
  }, [message]);
}

/** Runs `effect` the first time `value` is set (route params like `initialPrompt`). */
function useRunOnce<T>(value: T | undefined, effect: (value: T) => void): void {
  const handledRef = useRef(false);
  const runEffect = useEffectEvent(effect);

  useEffect(() => {
    if (value === undefined || handledRef.current) return;
    handledRef.current = true;
    runEffect(value);
  }, [value]);
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    // The status-bar strip matches the cream header.
    backgroundColor: naraColors.ivory,
  },
  // White sheet with rounded top corners, laid over the bottom of the cream header.
  panel: {
    flex: 1,
    marginTop: -CHAT_PANEL_OVERLAP,
    paddingTop: spacing.xs,
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: CHAT_PANEL_OVERLAP,
    borderTopRightRadius: CHAT_PANEL_OVERLAP,
    overflow: 'hidden',
  },
  chatContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.xs,
    flexGrow: 1,
  },
});
