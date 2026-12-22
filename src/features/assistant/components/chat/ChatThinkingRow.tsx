import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import type { OptimisticNaraThinking } from '../../utils/tier0PreClassifier';

/** List footer while NARA is working on a reply; her thinking pose shows in the header. */
export function ChatThinkingRow({ reaction }: { reaction: OptimisticNaraThinking }) {
  return (
    <View style={styles.bubble} accessibilityLiveRegion="polite">
      <Text style={styles.text}>{reaction.captionHint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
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
