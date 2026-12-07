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
  onOpenPrivacy: () => void;
  onOpenProfile: () => void;
  onOpenRewards: () => void;
  onReset: () => void;
}

/** Chat app bar: back, NARA + live status (opens Privacy Vault), profile, rewards, reset. */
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
        <ArrowLeft size={22} color={colors.textPrimary} />
      </IconButton>

      <Pressable
        onPress={onOpenPrivacy}
        style={styles.center}
        accessibilityRole="button"
        accessibilityLabel={`Sahabat Wondr. ${statusText}. Buka AI Privacy Vault`}
      >
        <View style={styles.titleRow}>
          <NaraMascot variant="head" mood={mood} size={40} backdrop="ivory" animated={isThinking} />
          <View style={styles.titleCol}>
            <Text style={styles.title}>Sahabat Wondr</Text>
            <View style={styles.titleRow}>
              <ShieldCheck size={12} color={colors.brandTealPressed} />
              <Text style={styles.status} numberOfLines={1}>
                {statusText}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>

      <View style={styles.right}>
        <IconButton label="Profil Sahabat dan Badge" onPress={onOpenProfile}>
          <Award size={18} color={colors.brandTealPressed} />
        </IconButton>
        <IconButton label="Quest dan Reward" onPress={onOpenRewards}>
          <Trophy size={18} color={colors.brandOrangeDark} />
        </IconButton>
        <IconButton label="Reset percakapan" onPress={onReset}>
          <RotateCcw size={18} color={colors.textPrimary} />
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
      style={({ pressed }) => [styles.iconBtn, pressed && interaction.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  titleCol: {
    flexShrink: 1,
    gap: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  status: {
    ...typography.micro,
    color: colors.textSecondary,
    flexShrink: 1,
  },
});
