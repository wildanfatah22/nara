import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Award,
  CalendarClock,
  Mic,
  Play,
  Receipt,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TransferDraft } from '@/app/navigation/types';
import { BottomSheetModal, BrandedLoader } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { AssistantIntentCards } from '../components/AssistantIntentCards';
import { ReceiptSplitModal } from '../components/ReceiptSplitModal';
import { useSahabatWondr, type ChatMessageItem } from '../hooks/useSahabatWondr';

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

const VOICE_SIMULATION_SAMPLES = [
  'Transfer ke Siti dua ratus ribu',
  'Isi GoPay nomor biasa 100 ribu',
  'Bulan ini aku habis berapa buat makan?',
  'Bayar listrik bulan ini',
] as const;

export function SahabatWondrScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatMessageItem>>(null);
  const initialPromptHandledRef = useRef(false);
  const {
    messages,
    schedules,
    rewardsWallet,
    isThinking,
    isMutatingAction,
    sendMessage,
    resetChat,
    createSplitBill,
    createRecurring,
    deleteRecurring,
    prepareRecurringExecution,
    acceptQuest,
    claimQuestReward,
  } = useSahabatWondr();

  const [inputText, setInputText] = useState('');
  const [voiceModalVisible, setVoiceModalVisible] = useState(false);
  const [receiptModalVisible, setReceiptModalVisible] = useState(false);

  const initialPrompt = route.params?.initialPrompt;
  useEffect(() => {
    if (initialPrompt && !initialPromptHandledRef.current) {
      initialPromptHandledRef.current = true;
      sendMessage(initialPrompt);
    }
  }, [initialPrompt, sendMessage]);

  const lastUserCommand =
    [...messages].reverse().find((m) => m.sender === 'USER')?.text ?? '';

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    setInputText('');
    sendMessage(trimmed);
  };

  const renderBubble = ({ item }: { item: ChatMessageItem }) => {
    const isUser = item.sender === 'USER';
    return (
      <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowBot]}>
        {!isUser ? (
          <View style={styles.botAvatar}>
            <Sparkles size={15} color={colors.textPrimary} />
          </View>
        ) : null}

        <View style={[styles.bubbleWrap, isUser ? styles.userWrap : styles.botWrap]}>
          <View style={[styles.bubble, isUser ? styles.userBubble : styles.botBubble]}>
            <Text style={[styles.bubbleText, isUser && styles.userBubbleText]}>
              {item.text}
            </Text>
          </View>

          {!isUser && item.response?.payload ? (
            <AssistantIntentCards
              payload={item.response.payload}
              intentId={item.response.intentId}
              onConfirmTransfer={(p, intentId) => {
                const draft: TransferDraft = {
                  inquiry: p.inquiry,
                  sourceAccountId: p.sourceAccount.id,
                  sourceProductName: p.sourceAccount.productName,
                  sourceAccountNumber: p.sourceAccount.accountNumber,
                  sourceBalance: p.sourceAccount.effectiveBalance,
                  amount: p.amount,
                  transferMethod: 'BI_FAST',
                  transferMethodLabel: 'Transfer BI Fast (Rp2.500)',
                  adminFee: p.adminFee,
                  purposeCode: 'OTHERS',
                  purposeLabel: 'Lainnya',
                  note: 'Via Sahabat Wondr',
                  extremeWarningText: p.extremeWarningText,
                  assistantContext: {
                    intentId,
                    kind: 'TRANSFER',
                  },
                };
                navigation.navigate('TransferConfirm', { draft });
              }}
              onConfirmTopupBill={(p, intentId) => {
                const draft: TransferDraft = {
                  inquiry: {
                    inquiryToken: p.inquiryToken,
                    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
                    recipient: {
                      accountHolderName: p.option.customerLabel,
                      bankCode: p.option.providerCode,
                      bankName: p.option.providerName,
                      accountNumber: p.option.customerId,
                      initials: p.option.providerName.slice(0, 2).toUpperCase(),
                    },
                    availableMethods: [],
                    purposes: [],
                  },
                  sourceAccountId: p.sourceAccount.id,
                  sourceProductName: p.sourceAccount.productName,
                  sourceAccountNumber: p.sourceAccount.accountNumber,
                  sourceBalance: p.sourceAccount.effectiveBalance,
                  amount: p.amount,
                  transferMethod: 'BI_FAST',
                  transferMethodLabel:
                    p.option.category === 'EWALLET' ? 'Top-up E-Wallet' : 'Pembayaran Tagihan',
                  adminFee: p.option.adminFee,
                  purposeCode: 'PURCHASE',
                  purposeLabel: p.option.providerName,
                  note: 'Via Sahabat Wondr',
                  assistantContext: {
                    intentId,
                    kind: p.option.category === 'EWALLET' ? 'EWALLET' : 'BILL',
                    optionId: p.option.id,
                    providerName: p.option.providerName,
                  },
                };
                navigation.navigate('TransferConfirm', { draft });
              }}
              onSelectCandidate={(cand, amt) => {
                const amountText = amt ? ` ${amt}` : '';
                sendMessage(`Transfer ke ${cand.accountHolderName}${amountText}`, {
                  displayUserText: `Pilih ${cand.accountHolderName} (${cand.bankName})`,
                });
              }}
              onOpenNewRecipient={() => navigation.navigate('NewRecipient')}
              onSwitchSourceAccount={(alt) => {
                if (!lastUserCommand) return;
                sendMessage(lastUserCommand, {
                  preferredSourceAccountId: alt.id,
                  displayUserText: `Ganti sumber dana ke ${alt.productName}`,
                });
              }}
              onSelectTopupOption={(opt, reqAmt) => {
                const amtPart = opt.billAmount ?? reqAmt ?? '';
                sendMessage(
                  `Bayar ${opt.providerName} ${amtPart}`.trim(),
                  {
                    selectedOptionId: opt.id,
                    displayUserText: `Pilih ${opt.customerLabel}`,
                  }
                );
              }}
              onPressMutationTx={(tx) => {
                navigation.navigate('CategoryTransactions', {
                  categoryCode: tx.categoryCode,
                  categoryName: tx.categoryName,
                  type: tx.type,
                  period: tx.period,
                });
              }}
              onCreateSplitBill={(splitPayload, intentId) => {
                createSplitBill({
                  intentId,
                  merchantName: splitPayload.merchantName,
                  totalAmount: splitPayload.totalAmount,
                  participants: splitPayload.participants,
                });
              }}
              onSaveRecurring={(recPayload, intentId) => {
                createRecurring({
                  intentId,
                  ...recPayload.draftSchedule,
                });
              }}
              onPressAnomalyCategory={(anom) => {
                navigation.navigate('CategoryTransactions', {
                  categoryCode: anom.categoryCode,
                  categoryName: anom.categoryName,
                  type: 'EXPENSE',
                  period: anom.period,
                });
              }}
              onAcceptQuest={acceptQuest}
              onClaimQuest={claimQuestReward}
              onOpenRewardsWallet={() => navigation.navigate('RewardsWallet')}
              liveQuests={rewardsWallet?.quests}
              isActionBusy={isMutatingAction}
            />
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* AppBar */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('PrivacyVault')}
          style={styles.headerCenter}
        >
          <View style={styles.titleRow}>
            <Sparkles size={16} color={colors.brandOrangeDark} />
            <Text style={styles.headerTitle}>Sahabat Wondr</Text>
          </View>
          <View style={styles.titleRow}>
            <ShieldCheck size={12} color={colors.brandTealPressed} />
            <Text style={styles.headerSub}>HITL Aman · Kontrol UU PDP</Text>
          </View>
        </Pressable>

        <View style={styles.headerRight}>
          <Pressable
            onPress={() => navigation.navigate('SahabatProfile')}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityLabel="Profil Sahabat dan Badge"
          >
            <Award size={18} color={colors.brandTealPressed} />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('RewardsWallet')}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityLabel="Quest dan Reward"
          >
            <Trophy size={18} color={colors.brandOrangeDark} />
          </Pressable>

          <Pressable
            onPress={resetChat}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityLabel="Reset percakapan"
          >
            <RotateCcw size={18} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {schedules.length > 0 ? (
          <View style={styles.scheduleBanner}>
            <View style={styles.scheduleHeader}>
              <CalendarClock size={15} color={colors.brandOrangeDark} />
              <Text style={styles.scheduleBannerTitle}>
                Jadwal Rutin Tersimpan ({schedules.length})
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.scheduleRow}
            >
              {schedules.map((sch) => (
                <View key={sch.id} style={styles.scheduleChip}>
                  <View style={styles.scheduleChipInfo}>
                    <Text style={styles.scheduleChipTitle} numberOfLines={1}>
                      {sch.title} · {formatIDR(sch.amount)}
                    </Text>
                    <Text style={styles.scheduleChipSub} numberOfLines={1}>
                      {sch.recipientName} ({sch.scheduleLabel})
                    </Text>
                  </View>

                  <Pressable
                    onPress={() =>
                      prepareRecurringExecution(sch.id, {
                        onSuccess: (p) => {
                          const draft: TransferDraft = {
                            inquiry: p.inquiry,
                            sourceAccountId: p.sourceAccount.id,
                            sourceProductName: p.sourceAccount.productName,
                            sourceAccountNumber: p.sourceAccount.accountNumber,
                            sourceBalance: p.sourceAccount.effectiveBalance,
                            amount: p.amount,
                            transferMethod: 'BI_FAST',
                            transferMethodLabel: 'Transfer BI Fast (Rp2.500)',
                            adminFee: p.adminFee,
                            purposeCode: 'OTHERS',
                            purposeLabel: 'Lainnya',
                            note: sch.title,
                          };
                          navigation.navigate('TransferConfirm', { draft });
                        },
                      })
                    }
                    style={styles.runSchedBtn}
                    accessibilityLabel="Eksekusi jadwal sekarang"
                  >
                    <Play size={12} color={colors.textPrimary} />
                    <Text style={styles.runSchedText}>Bayar</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => deleteRecurring(sch.id)}
                    hitSlop={6}
                    accessibilityLabel="Hapus jadwal"
                  >
                    <Trash2 size={14} color={colors.textSecondary} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderBubble}
          contentContainerStyle={styles.chatContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            isThinking ? (
              <View style={styles.thinkingRow}>
                <ActivityIndicator size="small" color={colors.brandTealPressed} />
                <Text style={styles.thinkingText}>Sahabat Wondr sedang memproses...</Text>
              </View>
            ) : undefined
          }
        />

        {/* Quick Prompt Chips */}
        <View style={styles.promptsWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promptsRow}
          >
            {QUICK_PROMPTS.map((prompt) => (
              <Pressable
                key={prompt}
                onPress={() => sendMessage(prompt)}
                style={({ pressed }) => [styles.promptChip, pressed && styles.pressed]}
              >
                <Text style={styles.promptText}>{prompt}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Composer */}
        <View
          style={[
            styles.composer,
            { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.xs },
          ]}
        >
          <Pressable
            onPress={() => setVoiceModalVisible(true)}
            style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
            accessibilityLabel="Input suara"
          >
            <Mic size={20} color={colors.textPrimary} />
          </Pressable>

          <Pressable
            onPress={() => setReceiptModalVisible(true)}
            style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
            accessibilityLabel="Scan struk split bill"
          >
            <Receipt size={19} color={colors.brandOrangeDark} />
          </Pressable>

          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Ketik perintah, mis. transfer ke Andi 500rb"
            placeholderTextColor={colors.textMuted}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            style={styles.textInput}
          />

          <Pressable
            onPress={handleSend}
            disabled={!inputText.trim() || isThinking}
            style={({ pressed }) => [
              styles.sendBtn,
              (!inputText.trim() || isThinking) && styles.sendBtnDisabled,
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Kirim pesan"
          >
            <Send size={18} color={colors.textPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Voice Simulation / Placeholder Modal (Option 1 for Expo Go) */}
      <BottomSheetModal
        visible={voiceModalVisible}
        onClose={() => setVoiceModalVisible(false)}
        sheetStyle={styles.sheet}
      >
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Input Suara (Simulasi Expo Go)</Text>
          <Pressable onPress={() => setVoiceModalVisible(false)} hitSlop={8}>
            <X size={22} color={colors.textPrimary} />
          </Pressable>
        </View>
        <Text style={styles.sheetDesc}>
          Speech-to-Text langsung di perangkat memerlukan Development Build. Pilih contoh
          perintah suara di bawah untuk langsung menguji respons asisten:
        </Text>

        <View style={styles.voiceList}>
          {VOICE_SIMULATION_SAMPLES.map((sample) => (
            <Pressable
              key={sample}
              onPress={() => {
                setVoiceModalVisible(false);
                sendMessage(sample);
              }}
              style={({ pressed }) => [styles.voiceOption, pressed && styles.pressed]}
            >
              <Mic size={16} color={colors.brandOrangeDark} />
              <Text style={styles.voiceOptionText}>&ldquo;{sample}&rdquo;</Text>
            </Pressable>
          ))}
        </View>
      </BottomSheetModal>

      <ReceiptSplitModal
        visible={receiptModalVisible}
        onClose={() => setReceiptModalVisible(false)}
        onCreateSplitBill={(payload) => createSplitBill(payload)}
        isBusy={isMutatingAction}
      />

      <BrandedLoader visible={isMutatingAction} variant="overlay" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
    gap: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  headerSub: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  chatContent: {
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.bgSecondary,
    flexGrow: 1,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  msgRowUser: {
    justifyContent: 'flex-end',
  },
  msgRowBot: {
    justifyContent: 'flex-start',
  },
  botAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.brandLime,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bubbleWrap: {
    maxWidth: '86%',
    gap: spacing.xs,
  },
  userWrap: {
    alignItems: 'flex-end',
  },
  botWrap: {
    flex: 1,
  },
  bubble: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 3,
  },
  userBubble: {
    backgroundColor: colors.surfaceDark,
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderTopLeftRadius: 4,
  },
  bubbleText: {
    ...typography.body,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  userBubbleText: {
    color: colors.bgPrimary,
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  thinkingText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  promptsWrap: {
    backgroundColor: colors.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: colors.bgSecondary,
    paddingVertical: spacing.sm,
  },
  promptsRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  promptChip: {
    backgroundColor: colors.infoMint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.brandTeal,
  },
  promptText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  micBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 96,
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    ...typography.body,
    color: colors.textPrimary,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brandTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  sheet: {
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  sheetDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  voiceList: {
    gap: spacing.sm,
  },
  voiceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  voiceOptionText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
  scheduleBanner: {
    backgroundColor: colors.bgPrimary,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
  },
  scheduleBannerTitle: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  scheduleRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  scheduleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  scheduleChipInfo: {
    maxWidth: 185,
    gap: 1,
  },
  scheduleChipTitle: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  scheduleChipSub: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  runSchedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brandTeal,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  runSchedText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
});
