import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Fingerprint } from 'lucide-react-native';
import { BottomSheetModal, PrimaryButton } from '@/components';
import { apiService } from '@/services';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { secureStorage } from '@/utils/secureStorage';
import { newBiometricToken, promptBiometric } from '../utils/biometricPrompt';

/** Let the Dashboard settle before the sheet slides up. */
const OPEN_DELAY_MS = 700;

/**
 * Shown on the Dashboard after a password login on a device that has a fingerprint sensor but no
 * biometric login yet. "Nanti Saja" hides it until the next password login.
 */
export function BiometricOfferSheet() {
  const isPending = useUiStore((s) => s.isBiometricOfferPending);
  const setPending = useUiStore((s) => s.setBiometricOfferPending);
  const showToast = useUiStore((s) => s.showToast);
  const [hasDelayPassed, setHasDelayPassed] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);
  const visible = isPending && hasDelayPassed;

  useEffect(() => {
    if (!isPending) return;
    const timer = setTimeout(() => setHasDelayPassed(true), OPEN_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setHasDelayPassed(false);
    };
  }, [isPending]);

  const dismiss = () => {
    if (isEnabling) return;
    setPending(false);
  };

  const enable = async () => {
    if (isEnabling) return;
    setIsEnabling(true);
    try {
      const approved = await promptBiometric({
        promptMessage: 'Aktifkan login biometrik',
        cancelLabel: 'Batal',
      });
      if (!approved) return;
      const deviceId = await secureStorage.getOrCreateDeviceId();
      const token = newBiometricToken(deviceId);
      // Server first: only keep the token locally once the server accepted it.
      await apiService.enrollBiometric({ deviceId, biometricToken: token });
      await secureStorage.setBiometricToken(token);
      setPending(false);
      showToast('Login biometrik aktif. Lain kali cukup pakai sidik jari.', 'success');
    } catch {
      showToast('Biometrik belum bisa diaktifkan. Coba lagi nanti.', 'error');
    } finally {
      setIsEnabling(false);
    }
  };

  return (
    <BottomSheetModal visible={visible} onClose={dismiss}>
      <View style={styles.handle} />
      <View style={styles.iconCircle}>
        <Fingerprint size={32} color={colors.brandOrangeDark} />
      </View>
      <Text style={styles.title}>Login lebih cepat pakai sidik jari</Text>
      <Text style={styles.message}>
        Aktifkan biometrik supaya lain kali kamu bisa masuk tanpa mengetik password.
      </Text>
      <PrimaryButton
        label={isEnabling ? 'Mengaktifkan...' : 'Aktifkan Biometrik'}
        onPress={() => void enable()}
        disabled={isEnabling}
      />
      <Pressable
        onPress={dismiss}
        disabled={isEnabling}
        hitSlop={8}
        style={({ pressed }) => [styles.laterBtn, pressed && styles.pressed]}
      >
        <Text style={styles.laterText}>Nanti Saja</Text>
      </Pressable>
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
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPeach,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  laterBtn: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  laterText: {
    ...typography.bodyBold,
    color: colors.brandOrangeDark,
  },
  pressed: {
    opacity: 0.72,
  },
});
