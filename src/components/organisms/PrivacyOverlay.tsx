import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';
import { WondrLogo } from '../atoms/WondrLogo';

interface PrivacyOverlayProps {
  visible: boolean;
}

/**
 * Full-screen cover that hides balances and account numbers while the app is in the background
 * or the app switcher.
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
