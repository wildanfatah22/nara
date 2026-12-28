import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '@/theme';

interface FloatingQRISButtonProps {
  onPress: () => void;
}

/** Black pill "QRIS" shortcut floating at the bottom of the dashboard. */
export function FloatingQRISButton({ onPress }: FloatingQRISButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="QRIS"
    >
      <Text style={styles.label}>QRIS</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 76,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceDark,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 8,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
  label: {
    color: colors.bgPrimary,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
});
