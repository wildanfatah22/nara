import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react-native';
import { NaraMascot, type NaraMood, type NaraPose } from '@/components';
import { colors, interaction, radius, spacing, typography } from '@/theme';

interface ChatHeaderProps {
  mood: NaraMood;
  pose: NaraPose;
  statusText: string;
  isThinking: boolean;
  /** Quests the user can still act on (offered, active or ready to claim). */
  openQuestCount: number;
  onBack: () => void;
  /** Set when Privacy Vault is on: tapping the title opens it. */
  onOpenPrivacy?: () => void;
  onOpenProfile: () => void;
  onOpenRewards: () => void;
  onReset: () => void;
}

const NARA_SIZE = 60;

/**
 * Chat app bar. NARA stands on the teal line at the bottom edge and changes pose with the latest
 * reply (pointing at a menu, thinking, celebrating), so the bubbles below need no avatar.
 */
export function ChatHeader({
  mood,
  pose,
  statusText,
  isThinking,
  openQuestCount,
  onBack,
  onOpenPrivacy,
  onOpenProfile,
  onOpenRewards,
  onReset,
}: ChatHeaderProps) {
  return (
    <View style={styles.header}>
      <IconButton label="Kembali" onPress={onBack}>
        <ArrowLeft size={22} color={colors.textPrimary} />
      </IconButton>

      <Pressable
        onPress={onOpenPrivacy}
        disabled={!onOpenPrivacy}
        style={styles.titleCol}
        accessibilityRole={onOpenPrivacy ? 'button' : 'header'}
        accessibilityLabel={
          onOpenPrivacy
            ? `Sahabat Wondr. ${statusText}. Buka AI Privacy Vault`
            : `Sahabat Wondr. ${statusText}`
        }
      >
        <Text style={styles.title} numberOfLines={1}>
          Sahabat Wondr
        </Text>
        <View style={styles.statusRow}>
          <View style={[styles.liveDot, isThinking && styles.liveDotBusy]} />
          <Text style={styles.status} numberOfLines={1}>
            {statusText}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={onOpenRewards}
        style={({ pressed }) => [styles.questPill, pressed && interaction.pressed]}
        accessibilityRole="button"
        accessibilityLabel={
          openQuestCount > 0
            ? `${openQuestCount} quest berjalan. Buka quest dan reward`
            : 'Buka quest dan reward'
        }
        hitSlop={6}
      >
        <Trophy size={14} color={colors.brandOrangeDark} />
        <Text style={styles.questText}>
          {openQuestCount > 0 ? `${openQuestCount} quest` : 'Quest'}
        </Text>
      </Pressable>

      <IconButton label="Mulai percakapan baru" onPress={onReset}>
        <RotateCcw size={18} color={colors.textSecondary} />
      </IconButton>

      <Pressable
        onPress={onOpenProfile}
        style={({ pressed }) => [styles.nara, pressed && interaction.pressed]}
        accessibilityRole="button"
        accessibilityLabel="NARA. Buka profil Sahabat dan badge"
      >
        <NaraMascot variant="full" mood={mood} pose={pose} size={NARA_SIZE} animated={isThinking} />
      </Pressable>
    </View>
  );
}

function IconButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.iconPressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.sm,
    paddingTop: spacing.xs,
    backgroundColor: colors.bgPrimary,
    // The "floor" NARA stands on.
    borderBottomWidth: 2,
    borderBottomColor: colors.naraTileTeal,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPressed: {
    backgroundColor: colors.tileGray,
  },
  titleCol: {
    flex: 1,
    paddingLeft: spacing.xs,
  },
  title: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.incomeGreen,
  },
  liveDotBusy: {
    backgroundColor: colors.brandOrange,
  },
  status: {
    ...typography.caption,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  questPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md - 2,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.tileOrange,
  },
  questText: {
    ...typography.captionMedium,
    fontWeight: '700',
    color: colors.brandOrangeDark,
  },
  // Bottom-aligned with no padding below, so NARA's feet sit on the teal border.
  nara: {
    alignSelf: 'flex-end',
  },
});
