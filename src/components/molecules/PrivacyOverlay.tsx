import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';
import { WondrLogo } from '../atoms/WondrLogo';

interface PrivacyOverlayProps {
  visible: boolean;
}

/**
 * Covers sensitive balances and account numbers edge-to-edge when the app enters background/switcher.
 */
export function PrivacyOverlay({ visible }: PrivacyOverlayProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      hardwareAccelerated
    >
      <View style={styles.container}>
        <WondrLogo variant="white" size="lg" />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brandOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
