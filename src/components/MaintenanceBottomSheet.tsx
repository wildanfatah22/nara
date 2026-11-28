import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import { BottomSheetModal } from './BottomSheetModal';
import { PrimaryButton } from './PrimaryButton';

interface MaintenanceBottomSheetProps {
  visible: boolean;
  title: string;
  message: string;
  buttonLabel?: string;
  onClose: () => void;
}

/**
 * Reusable alert bottom sheet matching Growth maintenance / coming soon alerts.
 */
export function MaintenanceBottomSheet({
  visible,
  title,
  message,
  buttonLabel = 'Oke',
  onClose,
}: MaintenanceBottomSheetProps) {
  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View style={styles.handle} />
      <View style={styles.titleRow}>
        <View style={styles.alertBadge}>
          <Text style={styles.alertMark}>!</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.message}>{message}</Text>
      <PrimaryButton label={buttonLabel} variant="dark" onPress={onClose} />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  alertBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.expenseCoral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertMark: {
    color: colors.bgPrimary,
    fontWeight: '800',
    fontSize: 14,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    flex: 1,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
});
