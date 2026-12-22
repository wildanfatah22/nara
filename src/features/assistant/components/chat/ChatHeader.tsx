import React, { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react-native';
import { NaraMascot, type NaraMood } from '@/components';
import { colors, interaction, naraColors, radius, spacing, typography } from '@/theme';

interface ChatHeaderProps {
  mood: NaraMood;
  statusText: string;
  isThinking: boolean;
  /** Quests the user can still act on (offered, active or ready to claim). */
  openQuestCount: number;
  onBack: () => void;
  /** Set when Privacy Vault is on: tapping the status pill opens it. */
  onOpenPrivacy?: () => void;
  onOpenProfile: () => void;
  onOpenRewards: () => void;
  onReset: () => void;
}

const HERO_SIZE = 64;
const RING_SIZE = HERO_SIZE + 16;

/** How far the white chat panel overlaps the header (see SahabatWondrScreen). */
export const CHAT_PANEL_OVERLAP = 24;

/**
 * Chat header (design option B): NARA's face as the hero above the conversation, with a status
 * pill that says what she is doing. Her expression follows the latest reply, so the bubbles
 * below carry no avatar. The hero folds away while the keyboard is open to keep room for chat.
 */
export function ChatHeader({
  mood,
  statusText,
  isThinking,
  openQuestCount,
  onBack,
  onOpenPrivacy,
  onOpenProfile,
  onOpenRewards,
  onReset,
}: ChatHeaderProps) {
  const isKeyboardOpen = useKeyboardOpen();

  return (
    <View style={styles.header}>
      <View style={styles.bar}>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          NARA
        </Text>

        <IconButton label="Kembali" onPress={onBack}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </IconButton>

        <View style={styles.actions}>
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
        </View>
      </View>

      {isKeyboardOpen ? null : (
        <View style={styles.hero}>
          <Pressable
            onPress={onOpenProfile}
            style={({ pressed }) => [styles.ring, pressed && interaction.pressed]}
            accessibilityRole="button"
            accessibilityLabel="NARA. Buka profil Sahabat dan badge"
          >
            <NaraMascot variant="head" mood={mood} size={HERO_SIZE} animated={isThinking} />
          </Pressable>

          <Pressable
            onPress={onOpenPrivacy}
            disabled={!onOpenPrivacy}
            style={styles.statusPill}
            accessibilityRole={onOpenPrivacy ? 'button' : 'text'}
            accessibilityLabel={onOpenPrivacy ? `${statusText}. Buka AI Privacy Vault` : statusText}
            accessibilityLiveRegion="polite"
          >
            <View style={[styles.liveDot, isThinking && styles.liveDotBusy]} />
            <Text style={styles.status} numberOfLines={1}>
              {statusText}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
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
    backgroundColor: naraColors.ivory,
    paddingBottom: CHAT_PANEL_OVERLAP + spacing.md,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.xs,
  },
  // Centred over the whole bar; drawn first so the buttons on top stay tappable.
  title: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
    position: 'absolute',
    left: 0,
    right: 0,
    top: spacing.xs,
    bottom: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: 44,
  },
  actions: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPressed: {
    backgroundColor: naraColors.ivorySand,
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
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 3,
    borderColor: colors.naraTileTeal,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '80%',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.bgPrimary,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.naraTileTeal,
  },
  liveDotBusy: {
    backgroundColor: colors.brandOrange,
  },
  status: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    flexShrink: 1,
  },
});
