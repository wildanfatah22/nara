import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { useUiStore } from '@/store/uiStore';
import { colors, spacing, typography } from '@/theme';
import { BottomSheetModal } from './BottomSheetModal';
import { PrimaryButton } from './PrimaryButton';

/**
 * Clean placeholder sheet for out-of-scope features in the video MVP.
 */
export function ComingSoonModal() {
  const comingSoonTitle = useUiStore((s) => s.comingSoonTitle);
  const closeComingSoon = useUiStore((s) => s.closeComingSoon);

  return (
    <BottomSheetModal visible={comingSoonTitle !== null} onClose={closeComingSoon}>
      <View style={styles.handle} />
      <View style={styles.iconWrap}>
        <Sparkles size={24} color={colors.brandOrange} />
      </View>
      <Text style={styles.title}>{comingSoonTitle} — Segera Hadir</Text>
      <Text style={styles.message}>
        Fitur ini disiapkan untuk pengembangan tahap berikutnya dan belum aktif pada scope
        demo copycat saat ini.
      </Text>
      <PrimaryButton label="Oke, Mengerti" onPress={closeComingSoon} />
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
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.tileOrange,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
});
