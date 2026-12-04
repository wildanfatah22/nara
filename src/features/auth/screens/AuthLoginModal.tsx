import React, { useEffect, useRef } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { ArrowLeft, Fingerprint } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, CustomNumpad } from '@/components';
import { ENV } from '@/config/env';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { PIN_LENGTH } from '@/utils/validators';
import { secureStorage } from '@/utils/secureStorage';
import { useAuthActions } from '../hooks/useAuthActions';
import { consumeAutoBiometricPrompt } from '../utils/biometricSession';

type Props = NativeStackScreenProps<RootStackParamList, 'AuthLogin'>;

export function AuthLoginModal({ navigation }: Props) {
  // Enforce Android FLAG_SECURE & iOS capture guard matching wondr.mp4 blacked-out auth screen
  usePreventScreenCapture();

  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const {
    pin,
    isLoading,
    errorMsg,
    biometricAvailable,
    isPrompting,
    handleDigit,
    handleBackspace,
    triggerBiometric,
    clearPin,
  } = useAuthActions();

  // Always call the latest triggerBiometric without re-running the auto-prompt effect when its
  // identity changes (it changes whenever isLoading flips).
  const triggerBiometricRef = useRef(triggerBiometric);
  useEffect(() => {
    triggerBiometricRef.current = triggerBiometric;
  }, [triggerBiometric]);

  // Auto-prompt at most once per login session, only while this screen is focused and the app
  // is in the foreground (a prompt opened during an AppState transition gets cancelled by the OS
  // and used to re-open repeatedly).
  useEffect(() => {
    if (!biometricAvailable) return;

    let cancelled = false;
    let appStateSub: { remove: () => void } | null = null;

    const run = async () => {
      if (cancelled || !navigation.isFocused()) return;
      if (!ENV.USE_MOCK_API) {
        const existingBio = await secureStorage.getBiometricToken();
        if (cancelled || !existingBio) return;
      }
      if (!consumeAutoBiometricPrompt()) return;
      void triggerBiometricRef.current();
    };

    if (AppState.currentState === 'active') {
      void run();
    } else {
      appStateSub = AppState.addEventListener('change', (next) => {
        if (next !== 'active') return;
        appStateSub?.remove();
        appStateSub = null;
        void run();
      });
    }

    return () => {
      cancelled = true;
      appStateSub?.remove();
    };
  }, [biometricAvailable, navigation]);

  useEffect(() => {
    return () => {
      clearPin();
    };
  }, [clearPin]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Login wondr</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.body}>
        <Text style={styles.title}>Masukkan PIN wondr</Text>
        <Text style={styles.subtitle}>
          Masukkan 6 digit PIN kamu untuk mengakses akun demo.
        </Text>

        <View style={styles.dotsRow}>
          {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
            const filled = idx < pin.length;
            return (
              <View
                key={idx}
                style={[
                  styles.pinDot,
                  filled && styles.pinDotFilled,
                  errorMsg ? styles.pinDotError : null,
                ]}
              />
            );
          })}
        </View>

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        {ENV.USE_MOCK_API ? (
          <View style={styles.demoHint}>
            <Text style={styles.demoHintText}>Mode Mock · PIN Demo: 123456</Text>
          </View>
        ) : null}

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => void triggerBiometric()}
            disabled={isLoading || isPrompting}
            style={({ pressed }) => [styles.bioBtn, pressed && styles.pressed]}
          >
            <Fingerprint size={18} color={colors.textPrimary} />
            <Text style={styles.bioText}>Gunakan Biometrik</Text>
          </Pressable>

          <Pressable
            onPress={() => openComingSoon('Lupa PIN')}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Text style={styles.forgotText}>Lupa PIN?</Text>
          </Pressable>
        </View>
      </View>

      <CustomNumpad
        onDigit={handleDigit}
        onBackspace={handleBackspace}
        showTripleZero={false}
      />

      <BrandedLoader visible={isLoading} variant="overlay" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  headerSpacer: {
    width: 36,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  pinDotFilled: {
    borderColor: colors.brandTeal,
    backgroundColor: colors.brandTeal,
  },
  pinDotError: {
    borderColor: colors.expenseCoral,
  },
  errorText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  demoHint: {
    backgroundColor: colors.infoMint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginBottom: spacing.lg,
  },
  demoHintText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    marginTop: spacing.sm,
  },
  bioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  bioText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  forgotText: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
  },
  pressed: {
    opacity: 0.72,
  },
});
