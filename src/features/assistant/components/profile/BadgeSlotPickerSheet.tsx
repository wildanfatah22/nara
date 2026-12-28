import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { BottomSheetModal, SheetHandle } from '@/components';
import type { BadgeItem } from '@/services/api/types';
import { colors, spacing, typography } from '@/theme';
import { BADGE_TIER_LABEL, BadgeIcon } from '../BadgeIcon';

interface BadgeSlotPickerSheetProps {
  activeSlotIdx: number | null;
  currentSlotBadge: BadgeItem | null;
  unlockedBadges: BadgeItem[];
  onAssign: (slotIdx: number, badgeId: string | null) => void;
  onClose: () => void;
}

/** Bottom sheet picker to assign or clear one of the 3 pinned RPG badge slots. */
export function BadgeSlotPickerSheet({
  activeSlotIdx,
  currentSlotBadge,
  unlockedBadges,
  onAssign,
  onClose,
}: BadgeSlotPickerSheetProps) {
  return (
    <BottomSheetModal
      visible={activeSlotIdx !== null}
      onClose={onClose}
      sheetStyle={styles.modalSheet}
      extraBottomPadding={0}
    >
      <SheetHandle />
      <Text style={styles.modalTitle}>
        Pilih Badge untuk Slot {(activeSlotIdx ?? 0) + 1}
      </Text>

      <ScrollView contentContainerStyle={styles.modalList}>
        {activeSlotIdx !== null && currentSlotBadge ? (
          <Pressable
            onPress={() => onAssign(activeSlotIdx, null)}
            style={styles.pickerRow}
          >
            <Text style={styles.clearSlotText}>Kosongkan Slot Ini</Text>
          </Pressable>
        ) : null}

        {unlockedBadges.map((bdg) => {
          const isSelectedInSlot = currentSlotBadge?.id === bdg.id;
          return (
            <Pressable
              key={bdg.id}
              onPress={() => activeSlotIdx !== null && onAssign(activeSlotIdx, bdg.id)}
              style={styles.pickerRow}
            >
              <BadgeIcon
                iconKey={bdg.iconKey}
                tier={bdg.tier}
                unlocked
                size="md"
              />
              <View style={styles.pickerInfo}>
                <Text style={styles.badgeTitle}>{bdg.title}</Text>
                <Text style={styles.badgeDesc} numberOfLines={1}>
                  {BADGE_TIER_LABEL[bdg.tier]}: {bdg.description}
                </Text>
              </View>
              {isSelectedInSlot ? (
                <Check size={18} color={colors.brandTealPressed} />
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  modalSheet: {
    maxHeight: '68%',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  modalList: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  pickerInfo: {
    flex: 1,
    gap: 2,
  },
  badgeTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  badgeDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  clearSlotText: {
    ...typography.bodyMedium,
    color: colors.expenseCoral,
  },
});
