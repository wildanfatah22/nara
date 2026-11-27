import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';

interface AboutProofBottomSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Info sheet "Tentang bukti transaksi" matching riwayattransaksi.mp4 (00:39 - 00:40).
 */
export function AboutProofBottomSheet({ visible, onClose }: AboutProofBottomSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.sm },
          ]}
        >
          <View style={styles.headerRow}>
            <Text style={styles.title}>Tentang bukti transaksi</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Tutup">
              <X size={22} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.bulletList}>
            <View style={styles.bulletRow}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>
                Bukti transaksi hanya mencakup transaksi yang dilakukan melalui wondr selama 1
                (satu) tahun terakhir.
              </Text>
            </View>

            <View style={styles.bulletRow}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>
                Transaksi yang dimaksud adalah yang dilakukan dari rekening tabungan, giro, dan
                kartu kredit.
              </Text>
            </View>
          </View>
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
  bulletList: {
    gap: spacing.md,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bulletDot: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  bulletText: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 22,
  },
});
