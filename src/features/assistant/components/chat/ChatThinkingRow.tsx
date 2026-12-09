import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NaraMascot } from '@/components';
import { colors, spacing, typography } from '@/theme';
import type { OptimisticNaraThinking } from '../../utils/tier0PreClassifier';

/** List footer while NARA is working on a reply. */
export function ChatThinkingRow({ reaction }: { reaction: OptimisticNaraThinking }) {
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <NaraMascot variant="head" mood={reaction.mood} size={28} backdrop="ivory" animated />
      <View style={styles.bubble}>
        <Text style={styles.text}>{reaction.captionHint}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  bubble: {
    backgroundColor: colors.tileGray,
    borderRadius: 18,
    borderTopLeftRadius: 6,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
  },
  text: {
    ...typography.body,
    fontStyle: 'italic',
    color: colors.textSecondary,
  },
});
