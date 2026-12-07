import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NaraMascot } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';
import type { OptimisticNaraThinking } from '../../utils/tier0PreClassifier';

/** List footer while NARA is working on a reply. */
export function ChatThinkingRow({ reaction }: { reaction: OptimisticNaraThinking }) {
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <NaraMascot variant="head" mood={reaction.mood} size={44} backdrop="ivory" animated />
      <View style={styles.bubble}>
        <Text style={styles.text}>{reaction.captionHint}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  bubble: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  text: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
});
