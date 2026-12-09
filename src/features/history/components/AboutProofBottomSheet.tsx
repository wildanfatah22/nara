import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { BottomSheetModal } from '@/components';
import { colors, spacing, typography } from '@/theme';

interface AboutProofBottomSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Info sheet "Tentang bukti transaksi" matching riwayattransaksi.mp4 (00:39 - 00:40).
 */
export function AboutProofBottomSheet({ visible, onClose }: AboutProofBottomSheetProps) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      sheetStyle={styles.sheet}
      extraBottomPadding={spacing.md}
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
