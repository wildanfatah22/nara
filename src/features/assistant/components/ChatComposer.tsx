import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowUp, Mic, Receipt } from 'lucide-react-native';
import { colors, spacing, typography } from '@/theme';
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

/** Memoized on its own so typing doesn't re-render the FlatList, quick prompts or NARA SVG mascots. */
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

  const hasText = Boolean(inputText.trim());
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
        {onPressReceipt ? (
          <Pressable
            onPress={onPressReceipt}
            style={({ pressed }) => [styles.sideBtn, pressed && styles.sidePressed]}
            accessibilityRole="button"
            accessibilityLabel="Foto struk untuk patungan"
          >
            <Receipt size={20} color={colors.textPrimary} />
          </Pressable>
        ) : null}

        <TextInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ketik atau ketuk mic untuk bicara"
          placeholderTextColor={colors.textMuted}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          maxLength={ASSISTANT_MESSAGE_MAX_LENGTH}
          multiline
          submitBehavior="submit"
          style={styles.textInput}
          accessibilityLabel="Pesan untuk NARA"
          accessibilityHint={isBusy ? 'NARA masih menjawab pesan sebelumnya' : undefined}
        />

        {/* One button, like most messaging apps: mic while empty, send once there is text. */}
        <Pressable
          onPress={hasText ? handleSend : onPressVoice}
          disabled={isBusy}
          style={({ pressed }) => [
            styles.actionBtn,
            isBusy && styles.actionDisabled,
            pressed && styles.actionPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={hasText ? 'Kirim pesan' : 'Rekam pesan suara'}
          accessibilityState={{ disabled: isBusy }}
        >
          {hasText ? (
            <ArrowUp size={22} color={colors.textPrimary} strokeWidth={2.5} />
          ) : (
            <Mic size={22} color={colors.textPrimary} />
          )}
        </Pressable>
      </View>
    </View>
  );
});

const ACTION_SIZE = 44;
const INPUT_HEIGHT = 46;
const MAIN_SIZE = 52;

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.bgPrimary,
    borderTopWidth: StyleSheet.hairlineWidth,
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
  sideBtn: {
    width: ACTION_SIZE,
    height: ACTION_SIZE,
    borderRadius: ACTION_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidePressed: {
    backgroundColor: colors.tileGray,
  },
  textInput: {
    flex: 1,
    minHeight: INPUT_HEIGHT,
    maxHeight: 112,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: INPUT_HEIGHT / 2,
    paddingHorizontal: spacing.lg,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 15,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  // The big teal circle from the design: mic while empty, send once there is text.
  actionBtn: {
    width: MAIN_SIZE,
    height: MAIN_SIZE,
    borderRadius: MAIN_SIZE / 2,
    backgroundColor: colors.naraTileTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionDisabled: {
    opacity: 0.35,
  },
  actionPressed: {
    opacity: 0.8,
  },
});
