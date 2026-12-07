import React, { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader } from '@/components';
import { colors, spacing } from '@/theme';
import { ChatBubble } from '../components/chat/ChatBubble';
import { ChatHeader } from '../components/chat/ChatHeader';
import { ChatThinkingRow } from '../components/chat/ChatThinkingRow';
import { ChatWelcomeHero } from '../components/chat/ChatWelcomeHero';
import { QuickPromptBar } from '../components/chat/QuickPromptBar';
import { RecurringScheduleBanner } from '../components/chat/RecurringScheduleBanner';
import { ChatComposer } from '../components/ChatComposer';
import { ReceiptSplitModal } from '../components/ReceiptSplitModal';
import { VoiceRecorderModal } from '../components/VoiceRecorderModal';
import { useAssistantCardActions } from '../hooks/useAssistantCardActions';
import { useAssistantChat, type ChatMessageItem } from '../hooks/useAssistantChat';
import { useRecurringSchedules } from '../hooks/useRecurringSchedules';
import { useRewardsWallet } from '../hooks/useRewards';
import { mapAssistantPayloadToNara } from '../utils/naraStateMapper';

type Props = NativeStackScreenProps<RootStackParamList, 'SahabatWondr'>;

const QUICK_PROMPTS = [
  'Transfer ke Siti 200rb',
  'Transfer ke Andi 500rb',
  'Isi GoPay 100rb',
  'Bayar listrik rumah',
  'Split bill Resto Menteng ke Siti dan Dewi sama rata',
  'Jadwalin transfer uang kos 1,5jt ke Dewi tiap tanggal 1',
  'Kenapa pengeluaran bulan ini bengkak?',
  'Cek progres quest aku',
  'Bulan ini habis berapa buat makan?',
  'Transfer ke Siti 11jt',
] as const;

const IDLE_STATUS_TEXT = 'NARA · Siap bantu transaksi';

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

  const { messages, isThinking, thinkingReaction, sendMessage, sendVoiceMessage, resetChat } =
    useAssistantChat();
  const { data: schedules = [] } = useRecurringSchedules();
  const { data: rewardsWallet } = useRewardsWallet();

  const lastUserCommand = useMemo(() => findLast(messages, 'USER')?.text ?? '', [messages]);
  const lastAssistantMessage = useMemo(() => findLast(messages, 'ASSISTANT'), [messages]);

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
    ({ item }: { item: ChatMessageItem }) => (
      <ChatBubble
        item={item}
        showFollowUps={item.id === lastMessageId && !isThinking}
        cardActions={cardActions}
        liveQuests={rewardsWallet?.quests}
        isActionBusy={isActionBusy}
        onFollowUpChip={handleFollowUpChip}
      />
    ),
    [cardActions, handleFollowUpChip, isActionBusy, isThinking, lastMessageId, rewardsWallet?.quests]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ChatHeader
        mood={headerMood}
        statusText={headerStatusText}
        isThinking={isThinking}
        onBack={() => navigation.goBack()}
        onOpenPrivacy={() => navigation.navigate('PrivacyVault')}
        onOpenProfile={() => navigation.navigate('SahabatProfile')}
        onOpenRewards={() => navigation.navigate('RewardsWallet')}
        onReset={resetChat}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <RecurringScheduleBanner
          schedules={schedules}
          onRun={runRecurringSchedule}
          onDelete={deleteRecurring}
        />

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderBubble}
          contentContainerStyle={styles.chatContent}
          onContentSizeChange={scrollToEnd}
          ListHeaderComponent={ChatWelcomeHero}
          ListFooterComponent={
            isThinking ? <ChatThinkingRow reaction={thinkingReaction} /> : undefined
          }
        />

        <QuickPromptBar prompts={QUICK_PROMPTS} onSelect={handleQuickPrompt} />

        <ChatComposer
          bottomInset={insets.bottom}
          isBusy={isThinking}
          onSend={handleSendFromComposer}
          onPressVoice={handleOpenVoice}
          onPressReceipt={handleOpenReceipt}
        />
      </KeyboardAvoidingView>

      <VoiceRecorderModal
        visible={voiceModalVisible}
        onClose={() => setVoiceModalVisible(false)}
        onSubmitVoice={sendVoiceMessage}
      />

      <ReceiptSplitModal
        visible={receiptModalVisible}
        onClose={() => setReceiptModalVisible(false)}
        onCreateSplitBill={createSplitBill}
        isBusy={isActionBusy}
      />

      <BrandedLoader visible={isActionBusy} variant="overlay" />
    </SafeAreaView>
  );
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
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.bgSecondary,
    flexGrow: 1,
  },
});
