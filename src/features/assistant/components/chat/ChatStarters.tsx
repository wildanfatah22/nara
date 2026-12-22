import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CornerDownLeft } from 'lucide-react-native';
import { colors, spacing, typography } from '@/theme';

interface ChatStartersProps {
  /** Ready-made first messages, shown under NARA's greeting until the user sends something. */
  starters: readonly string[];
  onSelectStarter: (prompt: string) => void;
  disabled?: boolean;
}

/** First-message suggestions under the welcome bubble (NARA herself stands in the header). */
export const ChatStarters = memo(function ChatStarters({
  starters,
  onSelectStarter,
  disabled = false,
}: ChatStartersProps) {
  if (starters.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Mulai dari salah satu ini</Text>
      {starters.map((prompt) => (
        <Pressable
          key={prompt}
          onPress={() => onSelectStarter(prompt)}
          disabled={disabled}
          style={({ pressed }) => [
            styles.starter,
            pressed && styles.starterPressed,
            disabled && styles.starterDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Kirim pesan: ${prompt}`}
          accessibilityState={{ disabled }}
        >
          <Text style={styles.starterText}>{prompt}</Text>
          <CornerDownLeft size={16} color={colors.tealInk} />
        </Pressable>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  // A teal rule on the left marks these as things you can say, not things NARA said.
  starter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm + 2,
    borderLeftWidth: 3,
    borderLeftColor: colors.naraTileTeal,
    backgroundColor: colors.infoMint,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  starterPressed: {
    backgroundColor: colors.tealMintLight,
  },
  starterDisabled: {
    opacity: 0.5,
  },
  starterText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    flex: 1,
  },
});
