import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '@/theme';
import { WondrLogo } from './WondrLogo';

interface PrivacyOverlayProps {
  visible: boolean;
}

/**
 * Covers sensitive balances and account numbers when the app enters background/switcher.
 */
export function PrivacyOverlay({ visible }: PrivacyOverlayProps) {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <WondrLogo variant="white" size="lg" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.brandOrange,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
});
