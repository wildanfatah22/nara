import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flame, ShieldCheck } from 'lucide-react-native';
import { NaraMascot } from '@/components';
import { ENV } from '@/config/env';
import type { AssistantRpgProfile } from '@/services/api/types';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { resolveAssistantCapabilities } from '../../utils/assistantCapabilities';
import { getNaraReactionForScreen } from '../../utils/naraStateMapper';

interface RpgHeroCardProps {
  profile: AssistantRpgProfile;
  fullName: string;
  initials: string;
}

/** RPG character sheet: avatar + level ring, financial class, Healthy XP bar, streak & NARA companion. */
export function RpgHeroCard({ profile, fullName, initials }: RpgHeroCardProps) {
  const xpRatio = Math.min(1, profile.xp / Math.max(1, profile.nextLevelXp));
  const reaction = getNaraReactionForScreen('profile_rpg');
  const healthyNote = resolveAssistantCapabilities(ENV.USE_MOCK_API).splitBill
    ? 'XP naik dari quest, Split Bill, Jadwal Rutin & voucher, bukan dari besar belanja'
    : 'XP naik dari quest, badge & kebiasaan sehat, bukan dari besar belanja';

  return (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <View style={styles.avatarRing}>
          <View style={styles.avatarInner}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
          <View style={styles.levelBadge}>
            <Text style={styles.levelBadgeText}>Lv.{profile.level}</Text>
          </View>
        </View>

        <View style={styles.heroIdentity}>
          <Text style={styles.userName}>{fullName}</Text>
          <View style={styles.classPill}>
            <NaraMascot variant="head" size={20} backdrop="ivory" />
            <Text style={styles.classTitle}>{profile.financialClass.title}</Text>
          </View>
          <Text style={styles.classDesc}>{profile.financialClass.description}</Text>
        </View>
      </View>

      <View style={styles.xpWrap}>
        <View style={styles.xpLabelRow}>
          <Text style={styles.xpText}>
            XP Kebiasaan Sehat: {profile.xp} / {profile.nextLevelXp} XP
          </Text>
          <View style={styles.streakChip}>
            <Flame size={13} color={colors.brandOrangeDark} />
            <Text style={styles.streakText}>{profile.streakDays} hari streak</Text>
          </View>
        </View>

        <View style={styles.xpTrack}>
          <View
            style={[
              styles.xpFill,
              { width: `${Math.max(8, Math.round(xpRatio * 100))}%` },
            ]}
          />
        </View>

        <View style={styles.healthyNoteRow}>
          <ShieldCheck size={14} color={colors.incomeGreen} />
          <Text style={styles.healthyNoteText}>{healthyNote}</Text>
        </View>

        <View style={styles.naraCompanionRow}>
          <NaraMascot
            variant="full"
            mood={reaction.mood}
            pose={reaction.pose}
            size={96}
            backdrop="ivory"
            animated
            interactive
            accessibilityLabel="Karakter NARA interaktif di Profil RPG"
          />
          <View style={styles.naraCompanionTextWrap}>
            <Text style={styles.naraCompanionTitle}>Pendamping Perjalanan RPG</Text>
            <Text style={styles.naraCompanionSub}>
              {reaction.captionHint} bersama NARA!
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2.5,
    borderColor: colors.brandTeal,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.infoMint,
    position: 'relative',
  },
  avatarInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  levelBadge: {
    position: 'absolute',
    bottom: -6,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
    borderWidth: 1,
    borderColor: colors.bgPrimary,
  },
  levelBadgeText: {
    ...typography.micro,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  heroIdentity: {
    flex: 1,
    gap: 4,
  },
  userName: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  classPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  classTitle: {
    ...typography.micro,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  classDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  xpWrap: {
    gap: spacing.xs + 2,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.bgSecondary,
  },
  xpLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  xpText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.tileOrange,
  },
  streakText: {
    ...typography.micro,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  xpTrack: {
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 4.5,
    backgroundColor: colors.brandTealPressed,
  },
  healthyNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  healthyNoteText: {
    ...typography.micro,
    color: colors.textSecondary,
    flex: 1,
  },
  naraCompanionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: naraColors.ivory,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
  },
  naraCompanionTextWrap: {
    flex: 1,
    gap: 2,
  },
  naraCompanionTitle: {
    ...typography.captionMedium,
    color: naraColors.navy,
    fontWeight: '700',
  },
  naraCompanionSub: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
});
