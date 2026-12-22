import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CornerDownLeft } from 'lucide-react-native';
import { NaraMascot } from '@/components';
import { colors, spacing, typography } from '@/theme';

interface ChatWelcomeHeroProps {
  /** Ready-made first messages. Hidden once the user has sent something. */
  starters: readonly string[];
  onSelectStarter: (prompt: string) => void;
  disabled?: boolean;
}

/** Top of the chat: NARA says hello and offers a few first messages to send. */
export const ChatWelcomeHero = memo(function ChatWelcomeHero({
  starters,
  onSelectStarter,
  disabled = false,
}: ChatWelcomeHeroProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.intro}>
        <NaraMascot
          variant="full"
          mood="happy"
          pose="waving"
          size={104}
          backdrop="ivory"
          animated
          interactive
          accessibilityLabel="Maskot NARA melambaikan tangan"
        />
        <View style={styles.introText}>
          <Text style={styles.title} accessibilityRole="header">
            Halo, aku NARA
          </Text>
          <Text style={styles.sub}>
            Tulis seperti chat biasa, atau tekan mikrofon kalau mau bicara.
          </Text>
        </View>
      </View>

      {starters.length > 0 ? (
        <View style={styles.starters}>
          <Text style={styles.startersLabel}>Mulai dari salah satu ini</Text>
          {starters.map((prompt, index) => (
            <Pressable
              key={prompt}
              onPress={() => onSelectStarter(prompt)}
              disabled={disabled}
              style={({ pressed }) => [
                styles.starter,
                index > 0 && styles.starterDivider,
                pressed && styles.starterPressed,
                disabled && styles.starterDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Kirim pesan: ${prompt}`}
              accessibilityState={{ disabled }}
            >
              <Text style={styles.starterText}>{prompt}</Text>
              <CornerDownLeft size={16} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.xl,
  },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  introText: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  sub: {
    ...typography.body,
    color: colors.textSecondary,
  },
  starters: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  startersLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  starter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  starterDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderLight,
  },
  starterPressed: {
    backgroundColor: colors.tileGray,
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
