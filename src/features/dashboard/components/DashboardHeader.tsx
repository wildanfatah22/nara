import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Award, Bell, LogOut, Receipt } from 'lucide-react-native';
import { WondrLogo } from '@/components';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';

interface DashboardHeaderProps {
  onPressHistory: () => void;
}

export function DashboardHeader({ onPressHistory }: DashboardHeaderProps) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const openComingSoon = useUiStore((s) => s.openComingSoon);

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

      {/* Greeting Row: Avatar + Hi, Nara! + Notifikasi & Bukti Transaksi */}
      <View style={styles.greetingRow}>
        <View style={styles.userLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.initials ?? 'NP'}</Text>
          </View>
          <Text style={styles.greetingText}>Hi, {user?.displayName ?? 'Nara'}!</Text>
        </View>

        <View style={styles.iconActions}>
          <Pressable
            onPress={() => openComingSoon('Notifikasi')}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Bell size={18} color={colors.textPrimary} />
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
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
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
  iconLabel: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
