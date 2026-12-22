import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import type { OptimisticNaraThinking } from '../../utils/tier0PreClassifier';

const DOTS = [0, 1, 2];

/** List footer while NARA is working on a reply: a typing pill plus what she is doing. */
export function ChatThinkingRow({ reaction }: { reaction: OptimisticNaraThinking }) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={reaction.captionHint}
      accessibilityLiveRegion="polite"
    >
      <TypingDots />
      <Text style={styles.caption} numberOfLines={2}>
        {reaction.captionHint}
      </Text>
    </View>
  );
}

function TypingDots() {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      loop = Animated.loop(
        Animated.timing(progress, { toValue: 1, duration: 1200, useNativeDriver: true })
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [progress]);

  return (
    <View style={styles.pill}>
      {DOTS.map((index) => {
        // Each dot rises in turn: a third of the cycle apart.
        const start = index / 3;
        const opacity = progress.interpolate({
          inputRange: [0, start, start + 1 / 6, start + 1 / 3, 1],
          outputRange: [0.35, 0.35, 1, 0.35, 0.35],
          extrapolate: 'clamp',
        });
        return <Animated.View key={index} style={[styles.dot, { opacity }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.tileGray,
    borderRadius: 18,
    borderTopLeftRadius: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.textSecondary,
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    flexShrink: 1,
  },
});
