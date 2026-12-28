import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Bell,
  ChevronRight,
  CircleStar,
  CircleUserRound,
  LogOut,
  ReceiptText,
} from 'lucide-react-native';
import { NaraMascot, WondrLogo } from '@/components';
import { BadgeIcon } from '@/features/assistant/components/BadgeIcon';
import { useRewardsWallet } from '@/features/assistant/hooks/useRewards';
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
            style={({ pressed }) => [styles.pillBtn, styles.poinBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="wondr Poin"
          >
            <CircleStar size={18} color={colors.textPrimary} />
            <Text style={styles.pillText}>Poin</Text>
          </Pressable>

          <Pressable
            onPress={() => void logout()}
            style={({ pressed }) => [styles.pillBtn, styles.logoutBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Keluar"
          >
            <LogOut size={18} color={colors.textPrimary} />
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
            <CircleUserRound size={34} color={colors.textPrimary} strokeWidth={1.9} />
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
              <Text style={styles.profilePillLabel} numberOfLines={1}>
                Profil & Wrapped
              </Text>
              <ChevronRight size={13} color={colors.textPrimary} />
            </View>
          </View>
        </Pressable>

        <View style={styles.iconActions}>
          <Pressable
            onPress={onPressNotifications}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <View style={styles.bellWrap}>
              <Bell size={24} color={colors.textPrimary} />
              {hasUnreadNotifications ? <View style={styles.unreadDot} /> : null}
            </View>
            <Text style={styles.iconLabel}>Notifikasi</Text>
          </Pressable>

          <Pressable
            onPress={onPressHistory}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <ReceiptText size={24} color={colors.textPrimary} />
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
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.headerGray,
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
    justifyContent: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  poinBtn: {
    borderColor: colors.brandOrangeSoft,
  },
  logoutBtn: {
    paddingHorizontal: spacing.md + 2,
  },
  pillText: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  userLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flexShrink: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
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
    borderColor: colors.headerGray,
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
    borderColor: colors.headerGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLvText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  greetingStack: {
    gap: 4,
    flexShrink: 1,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.infoMint,
  },
  profilePillLabel: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
    flexShrink: 1,
  },
  pinnedBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  greetingText: {
    ...typography.h1,
    color: colors.textPrimary,
    fontWeight: '800',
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
    alignItems: 'flex-start',
    gap: spacing.md,
    flexShrink: 0,
  },
  iconBtn: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  bellWrap: {
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -3,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.brandOrangeBright,
    borderWidth: 1.5,
    borderColor: colors.headerGray,
  },
  iconLabel: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});
