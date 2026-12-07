import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CalendarClock, Play, Trash2 } from 'lucide-react-native';
import type { RecurringScheduleItem } from '@/services/api/types';
import { colors, interaction, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

interface RecurringScheduleBannerProps {
  schedules: RecurringScheduleItem[];
  onRun: (schedule: RecurringScheduleItem) => void;
  onDelete: (scheduleId: string) => void;
}

/** Saved recurring transfers with quick "Bayar" (goes through confirm + PIN) and delete. */
export function RecurringScheduleBanner({
  schedules,
  onRun,
  onDelete,
}: RecurringScheduleBannerProps) {
  if (schedules.length === 0) return null;

  return (
    <View style={styles.banner}>
      <View style={styles.header}>
        <CalendarClock size={15} color={colors.brandOrangeDark} />
        <Text style={styles.title}>Jadwal Rutin Tersimpan ({schedules.length})</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {schedules.map((schedule) => (
          <View key={schedule.id} style={styles.chip}>
            <View style={styles.info}>
              <Text style={styles.chipTitle} numberOfLines={1}>
                {schedule.title} · {formatIDR(schedule.amount)}
              </Text>
              <Text style={styles.chipSub} numberOfLines={1}>
                {schedule.recipientName} ({schedule.scheduleLabel})
              </Text>
            </View>

            <Pressable
              onPress={() => onRun(schedule)}
              style={({ pressed }) => [styles.runBtn, pressed && interaction.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Bayar ${schedule.title} sekarang`}
            >
              <Play size={12} color={colors.textPrimary} />
              <Text style={styles.runText}>Bayar</Text>
            </Pressable>

            <Pressable
              onPress={() => onDelete(schedule.id)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Hapus jadwal ${schedule.title}`}
            >
              <Trash2 size={14} color={colors.textSecondary} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.bgPrimary,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
  },
  title: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  row: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  info: {
    maxWidth: 185,
    gap: 1,
  },
  chipTitle: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  chipSub: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  runBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brandTeal,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  runText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
});
