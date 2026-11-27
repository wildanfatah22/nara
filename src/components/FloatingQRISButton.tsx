import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QrCode } from 'lucide-react-native';
import { colors, radius } from '@/theme';

interface FloatingQRISButtonProps {
  onPress: () => void;
}

export function FloatingQRISButton({ onPress }: FloatingQRISButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="QRIS"
    >
      <View style={styles.inner}>
        <QrCode size={18} color={colors.bgPrimary} />
        <Text style={styles.label}>QRIS</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 66,
    height: 66,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceDark,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 8,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: {
    color: colors.bgPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
