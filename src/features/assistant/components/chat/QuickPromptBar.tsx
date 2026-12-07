import React, { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, interaction, radius, spacing, typography } from '@/theme';

interface QuickPromptBarProps {
  prompts: readonly string[];
  onSelect: (prompt: string) => void;
}

/** Horizontal row of ready-made commands above the composer. */
export const QuickPromptBar = memo(function QuickPromptBar({
  prompts,
  onSelect,
}: QuickPromptBarProps) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        keyboardShouldPersistTaps="handled"
      >
        {prompts.map((prompt) => (
          <Pressable
            key={prompt}
            onPress={() => onSelect(prompt)}
            style={({ pressed }) => [styles.chip, pressed && interaction.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.text}>{prompt}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: colors.bgSecondary,
    paddingVertical: spacing.sm,
  },
  row: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: colors.infoMint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.brandTeal,
  },
  text: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
});
