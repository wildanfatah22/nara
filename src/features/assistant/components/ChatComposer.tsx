import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Mic, Receipt, Send } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';

interface ChatComposerProps {
  bottomInset: number;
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
    if (!trimmed) return;
    setInputText('');
    onSend(trimmed);
  };

  const canSend = Boolean(inputText.trim()) && !isBusy;

  return (
    <View
      style={[
        styles.composer,
        { paddingBottom: Math.max(bottomInset, spacing.sm) + spacing.xs },
      ]}
    >
      <Pressable
        onPress={onPressVoice}
        style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
        accessibilityLabel="Input suara"
      >
        <Mic size={20} color={colors.textPrimary} />
      </Pressable>

      {onPressReceipt ? (
        <Pressable
          onPress={onPressReceipt}
          style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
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
        style={styles.textInput}
      />

      <Pressable
        onPress={handleSend}
        disabled={!canSend}
        style={({ pressed }) => [
          styles.sendBtn,
          !canSend && styles.sendBtnDisabled,
          pressed && styles.pressed,
        ]}
        accessibilityLabel="Kirim pesan"
      >
        <Send size={18} color={colors.textPrimary} />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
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
  pressed: {
    opacity: 0.72,
  },
});
