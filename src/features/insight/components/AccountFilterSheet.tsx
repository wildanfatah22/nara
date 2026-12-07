import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { BottomSheetModal, PrimaryButton } from '@/components';
import type { AccountItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';

interface AccountFilterSheetProps {
  visible: boolean;
  accounts: AccountItem[];
  selectedAccountIds: string[];
  onClose: () => void;
  onApply: (selectedIds: string[]) => void;
}

/**
 * Multi-select "Pilih rekening" bottom sheet matching insightrekap.mp4 (00:05 - 00:08).
 */
export function AccountFilterSheet({
  visible,
  accounts,
  selectedAccountIds,
  onClose,
  onApply,
}: AccountFilterSheetProps) {
  const [draftIds, setDraftIds] = useState<string[]>(selectedAccountIds);

  // Restart the draft from the applied selection each time the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraftIds(selectedAccountIds);
  }

  const toggleAccount = (id: string) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleReset = () => {
    setDraftIds([]);
  };

  const handleApply = () => {
    onApply(draftIds);
    onClose();
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose} sheetStyle={styles.sheet}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Pilih rekening</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={handleReset} hitSlop={8}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
          <Pressable onPress={onClose} hitSlop={8}>
            <X size={22} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <View style={styles.list}>
        {accounts.map((acc) => {
          const checked = draftIds.includes(acc.id);
          return (
            <Pressable
              key={acc.id}
              onPress={() => toggleAccount(acc.id)}
              style={({ pressed }) => [styles.accountCard, pressed && styles.pressed]}
            >
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked ? <Check size={14} color={colors.bgPrimary} strokeWidth={3} /> : null}
              </View>

              <View style={styles.accountInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.productName}>{acc.productName}</Text>
                  {acc.isPrimary ? (
                    <View style={styles.utamaBadge}>
                      <Text style={styles.utamaText}>Utama</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.accountNumber}>{acc.accountNumber}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <PrimaryButton label="Tampilkan" onPress={handleApply} />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingTop: spacing.xl,
    gap: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  resetText: {
    ...typography.bodyBold,
    color: colors.brandOrangeDark,
  },
  list: {
    gap: spacing.md,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: colors.bgPrimary,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgPrimary,
  },
  checkboxChecked: {
    borderColor: colors.textPrimary,
    backgroundColor: colors.textPrimary,
  },
  accountInfo: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  productName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  utamaBadge: {
    backgroundColor: colors.brandTeal,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  utamaText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  accountNumber: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.78,
  },
});
