import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import type { BadgeItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { BADGE_TIER_LABEL, BadgeIcon } from '../BadgeIcon';

interface BadgeShowcaseCardProps {
  pinnedSlots: (BadgeItem | null)[];
  disabled?: boolean;
  onSelectSlot: (slotIndex: number) => void;
}

/** 3-slot pinned badge showcase synced to the Dashboard header pill. */
export function BadgeShowcaseCard({
  pinnedSlots,
  disabled = false,
  onSelectSlot,
}: BadgeShowcaseCardProps) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Rak Pajangan Badge (3 Slot)</Text>
          <Text style={styles.sectionSub}>
            Ketuk slot untuk mengganti badge yang tampil di beranda
          </Text>
        </View>
      </View>

      <View style={styles.slotsRow}>
        {pinnedSlots.map((badge, idx) => (
          <Pressable
            key={`slot-${idx}`}
            onPress={() => onSelectSlot(idx)}
            disabled={disabled}
            style={({ pressed }) => [styles.slotBox, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={
              badge ? `Slot ${idx + 1}: ${badge.title}` : `Slot ${idx + 1}: Pilih Badge`
            }
          >
            {badge ? (
              <>
                <BadgeIcon
                  iconKey={badge.iconKey}
                  tier={badge.tier}
                  unlocked
                  size="lg"
                />
                <Text style={styles.slotBadgeTitle} numberOfLines={2}>
                  {badge.title}
                </Text>
                <Text style={styles.slotTier}>{BADGE_TIER_LABEL[badge.tier]}</Text>
              </>
            ) : (
              <>
                <View style={styles.emptySlotCircle}>
                  <Plus size={20} color={colors.textMuted} />
                </View>
                <Text style={styles.emptySlotLabel}>Pilih Badge</Text>
              </>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  sectionSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  slotsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  slotBox: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgSecondary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs + 2,
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 118,
    justifyContent: 'center',
  },
  slotBadgeTitle: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
  },
  slotTier: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  emptySlotCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlotLabel: {
    ...typography.micro,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.78,
  },
});
