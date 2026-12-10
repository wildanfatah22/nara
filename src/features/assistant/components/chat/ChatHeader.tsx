import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, Award, RotateCcw, ShieldCheck, Trophy } from 'lucide-react-native';
import { NaraMascot, type NaraMood } from '@/components';
import { colors, interaction, spacing, typography } from '@/theme';

interface ChatHeaderProps {
  mood: NaraMood;
  statusText: string;
  isThinking: boolean;
  onBack: () => void;
  /** Omit to make the NARA identity non-interactive (Privacy Vault hidden). */
  onOpenPrivacy?: () => void;
  onOpenProfile: () => void;
  onOpenRewards: () => void;
  onReset: () => void;
}

const ICON_COLOR = colors.textPrimary;

/** Chat app bar: back, NARA + live status (opens Privacy Vault when on), profile, rewards, reset. */
export function ChatHeader({
  mood,
  statusText,
  isThinking,
  onBack,
  onOpenPrivacy,
  onOpenProfile,
  onOpenRewards,
  onReset,
}: ChatHeaderProps) {
  return (
    <View style={styles.header}>
      <IconButton label="Kembali" onPress={onBack}>
        <ArrowLeft size={22} color={ICON_COLOR} />
      </IconButton>

      <Pressable
        onPress={onOpenPrivacy}
        disabled={!onOpenPrivacy}
        style={({ pressed }) => [styles.identity, pressed && interaction.pressed]}
        accessibilityRole={onOpenPrivacy ? 'button' : 'header'}
        accessibilityLabel={
          onOpenPrivacy
            ? `Sahabat Wondr. ${statusText}. Buka AI Privacy Vault`
            : `Sahabat Wondr. ${statusText}`
        }
      >
        <NaraMascot variant="head" mood={mood} size={36} backdrop="ivory" animated={isThinking} />
        <View style={styles.titleCol}>
          <Text style={styles.title} numberOfLines={1}>
            Sahabat Wondr
          </Text>
          <View style={styles.statusRow}>
            <ShieldCheck size={11} color={colors.tealInk} />
            <Text style={styles.status} numberOfLines={1}>
              {statusText}
            </Text>
          </View>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <IconButton label="Profil Sahabat dan badge" onPress={onOpenProfile}>
          <Award size={19} color={ICON_COLOR} />
        </IconButton>
        <IconButton label="Quest dan reward" onPress={onOpenRewards}>
          <Trophy size={19} color={ICON_COLOR} />
        </IconButton>
        <IconButton label="Mulai percakapan baru" onPress={onReset}>
          <RotateCcw size={19} color={ICON_COLOR} />
        </IconButton>
      </View>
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
    paddingLeft: spacing.xs,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bgPrimary,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderLight,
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
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingLeft: spacing.xs,
  },
  titleCol: {
    flexShrink: 1,
  },
  title: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  status: {
    ...typography.caption,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
