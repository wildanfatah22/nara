import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Mic, Receipt, Send } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { ASSISTANT_MESSAGE_MAX_LENGTH } from '../utils/chatMessages';

/** Show the character counter once the user gets close to the limit. */
const COUNTER_VISIBLE_FROM = ASSISTANT_MESSAGE_MAX_LENGTH - 50;

interface ChatComposerProps {
  bottomInset: number;
  /** True while NARA is answering: sending (text or voice) waits until the reply arrives. */
  isBusy: boolean;
  onSend: (text: string) => void;
  onPressVoice: () => void;
  /** Omit to hide the receipt-scan button (not supported by the live backend yet). */
  onPressReceipt?: () => void;
}

/**
 * Isolated memoized chat composer so typing in TextInput never triggers
 * re-renders of the FlatList, Quick Prompts, or NARA SVG mascots.
 */
export const ChatComposer = React.memo(function ChatComposer({
  bottomInset,
  isBusy,
  onSend,
  onPressVoice,
  onPressReceipt,
}: ChatComposerProps) {
  const [inputText, setInputText] = useState('');

  const handleSend = () => {
    const trimmed = inputText.trim();
    // The keyboard's send key bypasses the disabled button, so check here too.
    if (!trimmed || isBusy) return;
    setInputText('');
    onSend(trimmed);
  };

  const canSend = Boolean(inputText.trim()) && !isBusy;
  const remaining = ASSISTANT_MESSAGE_MAX_LENGTH - inputText.length;
  const showCounter = inputText.length >= COUNTER_VISIBLE_FROM;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(bottomInset, spacing.sm) + spacing.xs }]}>
      {showCounter ? (
        <Text
          style={[styles.counter, remaining === 0 && styles.counterLimit]}
          accessibilityLiveRegion="polite"
        >
          {remaining === 0
            ? `Maksimal ${ASSISTANT_MESSAGE_MAX_LENGTH} karakter`
            : `Sisa ${remaining} karakter`}
        </Text>
      ) : null}
      <View style={styles.composer}>
        <Pressable
          onPress={onPressVoice}
          disabled={isBusy}
          style={({ pressed }) => [
            styles.micBtn,
            isBusy && styles.btnDisabled,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Input suara"
          accessibilityState={{ disabled: isBusy }}
        >
          <Mic size={20} color={colors.textPrimary} />
        </Pressable>

        {onPressReceipt ? (
          <Pressable
            onPress={onPressReceipt}
            style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Scan struk split bill"
          >
            <Receipt size={19} color={colors.brandOrangeDark} />
          </Pressable>
        ) : null}

        <TextInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ketik perintah, mis. transfer ke Andi 500rb"
          placeholderTextColor={colors.textMuted}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          maxLength={ASSISTANT_MESSAGE_MAX_LENGTH}
          style={styles.textInput}
          accessibilityLabel="Pesan untuk NARA"
          accessibilityHint={isBusy ? 'NARA sedang menjawab pesan sebelumnya' : undefined}
        />

        <Pressable
          onPress={handleSend}
          disabled={!canSend}
          style={({ pressed }) => [
            styles.sendBtn,
            !canSend && styles.sendBtnDisabled,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Kirim pesan"
          accessibilityState={{ disabled: !canSend }}
        >
          <Send size={18} color={colors.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  counter: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'right',
    marginBottom: spacing.xs,
  },
  counterLimit: {
    color: colors.expenseCoral,
  },
  btnDisabled: {
    opacity: 0.5,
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
  pressed: {
    opacity: 0.72,
  },
});
