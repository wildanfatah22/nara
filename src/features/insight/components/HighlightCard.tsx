import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NaraMascot } from '@/components';
import { getNaraReactionForScreen } from '@/features/assistant/utils/naraStateMapper';
import type { InsightHighlightData } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';

interface HighlightCardProps {
  highlight: InsightHighlightData;
  onPressDetail: () => void;
}

export function HighlightCard({ highlight, onPressDetail }: HighlightCardProps) {
  const naraReaction = getNaraReactionForScreen('insight_highlight');

  return (
    <Pressable
      onPress={onPressDetail}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.left}>
        <Text style={styles.date}>{highlight.publishedDate}</Text>
        <Text style={styles.title}>{highlight.title}</Text>
        <Text style={styles.description}>{highlight.shortDescription}</Text>
        <Text style={styles.link}>Lihat Detailnya</Text>
      </View>

      <View style={styles.artBox}>
        <NaraMascot
          variant="head"
          mood={naraReaction.mood}
          size={50}
          backdrop="ivory"
        />
        <Text style={styles.artLabel}>Life Goals</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  left: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  date: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    fontSize: 15,
  },
  description: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  link: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  artBox: {
    width: 82,
    height: 92,
    borderRadius: radius.md,
    backgroundColor: colors.tileLime,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
  },
  artLabel: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
