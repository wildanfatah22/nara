import React, { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader } from '@/components';
import { FEATURES } from '@/config/features';
import { colors, spacing } from '@/theme';
import { ChatBubble } from '../components/chat/ChatBubble';
import { ChatHeader } from '../components/chat/ChatHeader';
import { ChatThinkingRow } from '../components/chat/ChatThinkingRow';
import { ChatWelcomeHero } from '../components/chat/ChatWelcomeHero';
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
import { describeAssistantCard, describeChatMessage } from '../utils/chatAccessibility';
import { mapAssistantPayloadToNara } from '../utils/naraStateMapper';

type Props = NativeStackScreenProps<RootStackParamList, 'SahabatWondr'>;

const IDLE_STATUS_TEXT = 'Siap bantu transaksimu';
const NO_STARTERS: readonly string[] = [];

function findLast(
  messages: ChatMessageItem[],
  sender: ChatMessageItem['sender']
): ChatMessageItem | undefined {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.sender === sender) return messages[i];
  }
  return undefined;
}

export function SahabatWondrScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatMessageItem>>(null);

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
  const scrollToEnd = useCallback(() => listRef.current?.scrollToEnd({ animated: true }), []);

  const lastMessageId = messages[messages.length - 1]?.id;
  const renderBubble = useCallback(
    ({ item, index }: { item: ChatMessageItem; index: number }) => (
      <ChatBubble
        item={item}
        isFirstInGroup={index === 0 || messages[index - 1]?.sender !== item.sender}
        showFollowUps={item.id === lastMessageId && !isThinking}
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
      isThinking,
      lastMessageId,
      messages,
      retryMessage,
      rewardsWallet?.quests,
      suggestions,
    ]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ChatHeader
        mood={headerMood}
        statusText={headerStatusText}
        isThinking={isThinking}
        onBack={() => navigation.goBack()}
        onOpenPrivacy={
          FEATURES.privacyVault ? () => navigation.navigate('PrivacyVault') : undefined
        }
        onOpenProfile={() => navigation.navigate('SahabatProfile')}
        onOpenRewards={() => navigation.navigate('RewardsWallet')}
        onReset={resetChat}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {capabilities.recurringSchedules ? (
          <RecurringScheduleBanner
            schedules={schedules}
            onRun={runRecurringSchedule}
            onDelete={deleteRecurring}
          />
        ) : null}

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderBubble}
          contentContainerStyle={styles.chatContent}
          onContentSizeChange={scrollToEnd}
          ListHeaderComponent={
            <ChatWelcomeHero
              starters={lastUserMessage ? NO_STARTERS : quickPrompts}
              onSelectStarter={handleQuickPrompt}
              disabled={isThinking}
            />
          }
          ListFooterComponent={
            isThinking ? <ChatThinkingRow reaction={thinkingReaction} /> : undefined
          }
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
    backgroundColor: colors.bgPrimary,
  },
  flex: {
    flex: 1,
  },
  chatContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.xs,
    flexGrow: 1,
  },
});
