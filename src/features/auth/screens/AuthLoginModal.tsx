import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Eye, EyeOff, Fingerprint } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, PrimaryButton, ScreenHeader } from '@/components';
import { ENV } from '@/config/env';
import { useScreenCaptureGuard } from '@/hooks/useScreenCaptureGuard';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { PIN_LENGTH } from '@/utils/validators';
import { useAuthActions } from '../hooks/useAuthActions';
import { useBiometricLogin } from '../hooks/useBiometricLogin';

type Props = NativeStackScreenProps<RootStackParamList, 'AuthLogin'>;

/**
 * "Login dengan password", styled after wondr. Opened from PreLogin only when the user picks
 * "Gunakan Password" in the biometric dialog, or when biometric login is not set up. The demo
 * backend only has the 6-digit PIN, so the password is sent to `/auth/login` as `pin`.
 */
export function AuthLoginModal(_props: Props) {
  // FLAG_SECURE / iOS capture guard, switched by FEATURES.screenCaptureGuard
  useScreenCaptureGuard();

  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const showToast = useUiStore((s) => s.showToast);
  const { password, isLoading, errorMsg, setPassword, submitPassword, clearPassword } =
    useAuthActions();
  const biometric = useBiometricLogin();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handleBiometric = async () => {
    const outcome = await biometric.loginWithBiometric();
    if (outcome === 'not_enrolled') {
      showToast(
        'Biometrik belum aktif. Masuk dengan password dulu untuk mengaktifkannya.',
        'error'
      );
    }
  };

  useEffect(() => {
    return () => {
      clearPassword();
    };
  }, [clearPassword]);

  const canSubmit = password.length === PIN_LENGTH && !isLoading && !biometric.isBusy;
  const showLabel = isFocused || password.length > 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenHeader
          title=""
          align="start"
          right={
            biometric.isAvailable ? (
              <Pressable
                onPress={() => void handleBiometric()}
                disabled={isLoading || biometric.isBusy}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Login dengan biometrik"
                style={({ pressed }) => [styles.bioBtn, pressed && styles.pressed]}
              >
                <Fingerprint size={22} color={colors.textPrimary} />
              </Pressable>
            ) : undefined
          }
        />

        <View style={styles.body}>
          <Text style={styles.title}>Login dengan password</Text>

          <View
            style={[
              styles.field,
              isFocused && styles.fieldFocused,
              errorMsg ? styles.fieldError : null,
            ]}
          >
            <View style={styles.fieldInputCol}>
              {showLabel ? <Text style={styles.fieldLabel}>Password</Text> : null}
              <TextInput
                value={password}
                onChangeText={setPassword}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onSubmitEditing={submitPassword}
                placeholder={showLabel ? undefined : 'Password'}
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!isPasswordVisible}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password"
                textContentType="password"
                maxLength={PIN_LENGTH}
                returnKeyType="done"
                editable={!isLoading}
                style={styles.fieldInput}
                accessibilityLabel="Password"
              />
            </View>
            <Pressable
              onPress={() => setIsPasswordVisible((v) => !v)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={isPasswordVisible ? 'Sembunyikan password' : 'Tampilkan password'}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              {isPasswordVisible ? (
                <EyeOff size={22} color={colors.textPrimary} />
              ) : (
                <Eye size={22} color={colors.textPrimary} />
              )}
            </Pressable>
          </View>

          <Text style={[styles.helperText, errorMsg ? styles.helperTextError : null]}>
            {errorMsg ?? 'Pastikan password yang dimasukkan sesuai kriteria.'}
          </Text>

          {ENV.USE_MOCK_API ? (
            <View style={styles.demoHint}>
              <Text style={styles.demoHintText}>Mode Mock · Password demo: 123456</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <PrimaryButton label="Login" onPress={submitPassword} disabled={!canSubmit} />
          <Pressable
            onPress={() => openComingSoon('Lupa Password')}
            hitSlop={8}
            style={({ pressed }) => [styles.forgotBtn, pressed && styles.pressed]}
          >
            <Text style={styles.forgotText}>Lupa Password</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <BrandedLoader visible={isLoading || biometric.isBusy} variant="overlay" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  flex: {
    flex: 1,
  },
  body: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.xl,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 60,
    borderWidth: 1,
    borderColor: colors.textSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  fieldFocused: {
    borderColor: colors.textPrimary,
    borderWidth: 1.5,
  },
  fieldError: {
    borderColor: colors.expenseCoral,
  },
  fieldInputCol: {
    flex: 1,
    justifyContent: 'center',
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  fieldInput: {
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: Platform.OS === 'ios' ? spacing.xs : 0,
  },
  helperText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginHorizontal: spacing.md,
  },
  helperTextError: {
    color: colors.expenseCoral,
  },
  demoHint: {
    alignSelf: 'flex-start',
    backgroundColor: colors.infoMint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginTop: spacing.lg,
  },
  demoHintText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.md,
    alignItems: 'stretch',
  },
  forgotBtn: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
  },
  forgotText: {
    ...typography.bodyBold,
    color: colors.brandOrangeDark,
  },
  bioBtn: {
    padding: spacing.xs,
  },
  pressed: {
    opacity: 0.72,
  },
});
