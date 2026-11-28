import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Award, Bell, LogOut, Receipt } from 'lucide-react-native';
import { WondrLogo } from '@/components';
import { BadgeIcon } from '@/features/assistant/components/BadgeIcon';
import { useSahabatWondr } from '@/features/assistant/hooks/useSahabatWondr';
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
  const { rewardsWallet } = useSahabatWondr();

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

      {/* Greeting Row: Avatar + Hi, Nara! + 3 Mini Badge Icons + Actions */}
      <View style={styles.greetingRow}>
        <Pressable
          onPress={onPressProfile}
          style={({ pressed }) => [styles.userLeft, pressed && styles.pressed]}
          accessibilityLabel="Buka Profil Sahabat & Pajangan Badge"
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.initials ?? 'NP'}</Text>
            {profile ? (
              <View style={styles.miniLvPill}>
                <Text style={styles.miniLvText}>{profile.level}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.greetingStack}>
            <Text style={styles.greetingText}>Hi, {user?.displayName ?? 'Nara'}!</Text>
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
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.8,
    borderColor: colors.brandTeal,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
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
    gap: 3,
  },
  pinnedBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  greetingText: {
    ...typography.h2,
    color: colors.textPrimary,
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
