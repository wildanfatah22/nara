import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { PrimaryButton } from './PrimaryButton';

/**
 * Clean placeholder sheet for out-of-scope features in the video MVP.
 */
export function ComingSoonModal() {
  const insets = useSafeAreaInsets();
  const comingSoonTitle = useUiStore((s) => s.comingSoonTitle);
  const closeComingSoon = useUiStore((s) => s.closeComingSoon);

  return (
    <Modal
      visible={comingSoonTitle !== null}
      transparent
      animationType="slide"
      onRequestClose={closeComingSoon}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeComingSoon} />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.sm },
          ]}
        >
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
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlayBackdrop,
  },
  sheet: {
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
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
