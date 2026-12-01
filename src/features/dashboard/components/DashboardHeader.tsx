import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Award, Bell, ChevronRight, LogOut, Receipt } from 'lucide-react-native';
import { NaraMascot, WondrLogo } from '@/components';
import { BadgeIcon } from '@/features/assistant/components/BadgeIcon';
import { useRewardsWallet } from '@/features/assistant/hooks/useSahabatWondr';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';

interface DashboardHeaderProps {
  onPressHistory: () => void;
  onPressNotifications: () => void;
  onPressProfile: () => void;
  hasUnreadNotifications?: boolean;
}

export function DashboardHeader({
  onPressHistory,
  onPressNotifications,
  onPressProfile,
  hasUnreadNotifications = true,
}: DashboardHeaderProps) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const hasSeenProfileHint = useUiStore((s) => s.hasSeenProfileHint);
  const hasViewedWrapped = useUiStore((s) => s.hasViewedWrapped);
  const dismissProfileHint = useUiStore((s) => s.dismissProfileHint);
  const { data: rewardsWallet } = useRewardsWallet();

  const profile = rewardsWallet?.profile;
  const pinnedBadges = (profile?.pinnedBadgeIds ?? [])
    .slice(0, 3)
    .map((id) => rewardsWallet?.badges.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  return (
    <View style={styles.container}>
      {/* Top Bar: Logo + Poin + Keluar */}
      <View style={styles.topRow}>
        <WondrLogo variant="dark" size="sm" />

        <View style={styles.topActions}>
          <Pressable
            onPress={() => openComingSoon('wondr Poin')}
            style={({ pressed }) => [styles.pillBtn, pressed && styles.pressed]}
          >
            <Award size={15} color={colors.brandOrange} />
            <Text style={styles.pillText}>Poin</Text>
          </Pressable>

          <Pressable
            onPress={() => void logout()}
            style={({ pressed }) => [styles.pillBtn, pressed && styles.pressed]}
          >
            <LogOut size={15} color={colors.textPrimary} />
            <Text style={styles.pillText}>Keluar</Text>
          </Pressable>
        </View>
      </View>

      {/* Greeting Row: Avatar (Story Ring) + Hi, Nara! + Interactive 3-Badge Pill + Actions */}
      <View style={styles.greetingRow}>
        <Pressable
          onPress={() => {
            dismissProfileHint();
            onPressProfile();
          }}
          style={({ pressed }) => [styles.userLeft, pressed && styles.pressed]}
          accessibilityLabel="Buka Profil Sahabat, Pajangan 3 Badge, dan wondr Wrapped"
        >
          <View
            style={[
              styles.avatar,
              !hasViewedWrapped && styles.avatarStoryRing,
            ]}
          >
            <Text style={styles.avatarText}>{user?.initials ?? 'NP'}</Text>
            {!hasViewedWrapped ? <View style={styles.storyNewDot} /> : null}
            {profile ? (
              <View style={styles.miniLvPill}>
                <Text style={styles.miniLvText}>{profile.level}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.greetingStack}>
            <Text style={styles.greetingText}>Hi, {user?.displayName ?? 'Nara'}!</Text>
            <View style={styles.profilePill}>
              {pinnedBadges.length > 0 ? (
                <View style={styles.pinnedBadgesRow}>
                  {pinnedBadges.map((bdg) => (
                    <BadgeIcon
                      key={bdg.id}
                      iconKey={bdg.iconKey}
                      tier={bdg.tier}
                      unlocked={bdg.unlocked}
                      size="xs"
                    />
                  ))}
                </View>
              ) : null}
              <Text style={styles.profilePillLabel}>Profil & Wrapped</Text>
              <ChevronRight size={13} color={colors.textSecondary} />
            </View>
          </View>
        </Pressable>

        <View style={styles.iconActions}>
          <Pressable
            onPress={onPressNotifications}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <View style={styles.bellWrap}>
              <Bell size={18} color={colors.textPrimary} />
              {hasUnreadNotifications ? <View style={styles.unreadDot} /> : null}
            </View>
            <Text style={styles.iconLabel}>Notifikasi</Text>
          </Pressable>

          <Pressable
            onPress={onPressHistory}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Receipt size={18} color={colors.textPrimary} />
            <Text style={styles.iconLabel}>Bukti Transaksi</Text>
          </Pressable>
        </View>
      </View>

      {/* First-visit Coachmark Hint */}
      {!hasSeenProfileHint ? (
        <View style={styles.coachmarkCard}>
          <View style={styles.coachmarkLeft}>
            <NaraMascot variant="head" size={26} backdrop="ivory" />
            <Text style={styles.coachmarkText}>
              Ketuk profil & 3 badge di atas untuk pajang badge RPG atau buka wondr Wrapped!
            </Text>
          </View>
          <Pressable
            onPress={dismissProfileHint}
            style={({ pressed }) => [styles.coachmarkBtn, pressed && styles.pressed]}
          >
            <Text style={styles.coachmarkBtnText}>Mengerti</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  pillText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.brandTeal,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarStoryRing: {
    borderColor: colors.brandOrange,
    borderWidth: 2.5,
  },
  storyNewDot: {
    position: 'absolute',
    top: -2,
    left: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.brandOrange,
    borderWidth: 1.5,
    borderColor: colors.bgPrimary,
  },
  miniLvPill: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.brandLime,
    borderWidth: 1,
    borderColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLvText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  avatarText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  greetingStack: {
    gap: 4,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSecondary,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  profilePillLabel: {
    ...typography.micro,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  pinnedBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  greetingText: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  coachmarkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceDark,
  },
  coachmarkLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  coachmarkText: {
    ...typography.caption,
    color: colors.bgPrimary,
    flex: 1,
    lineHeight: 16,
  },
  coachmarkBtn: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  coachmarkBtnText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  iconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBtn: {
    alignItems: 'center',
    gap: 2,
  },
  bellWrap: {
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.expenseCoral,
    borderWidth: 1,
    borderColor: colors.bgPrimary,
  },
  iconLabel: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
