import { useCallback, useEffect, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import { ApiClientError } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { secureStorage } from '@/utils/secureStorage';
import { PIN_LENGTH, validatePin } from '@/utils/validators';

const BIOMETRIC_COOLDOWN_MS = 2500;

let activeBiometricPromise: Promise<void> | null = null;
let lastBiometricSuccessAt = 0;

export function useAuthActions(onSuccess?: () => void) {
  const setSession = useAuthStore((s) => s.setSession);
  const showToast = useUiStore((s) => s.showToast);

  const [pin, setPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const hasHw = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        if (active) setBiometricAvailable(hasHw && enrolled);
      } catch {
        if (active) setBiometricAvailable(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const submitPinLogin = useCallback(
    async (enteredPin: string) => {
      if (!validatePin(enteredPin)) return;
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const deviceId = await secureStorage.getOrCreateDeviceId();
        const identifier =
          (await secureStorage.getLastIdentifier()) ?? ENV.DEFAULT_LOGIN_IDENTIFIER;
        const session = await apiService.login({
          identifier,
          pin: enteredPin,
          deviceId,
        });
        await secureStorage.setLastIdentifier(identifier);
        await setSession(session);
        if (!ENV.USE_MOCK_API && biometricAvailable) {
          try {
            let bioToken = await secureStorage.getBiometricToken();
            if (!bioToken) {
              bioToken = `bio-bound-${deviceId}-${Date.now()}`;
              await secureStorage.setBiometricToken(bioToken);
            }
            await apiService.enrollBiometric({
              deviceId,
              biometricToken: bioToken,
            });
          } catch {
            // Non-blocking: PIN login succeeds even if biometric enrollment is deferred
          }
        }
        setPin('');
        onSuccess?.();
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : 'Gagal masuk. Silakan coba kembali.';
        setErrorMsg(message);
        setPin('');
      } finally {
        setIsLoading(false);
      }
    },
    [biometricAvailable, onSuccess, setSession]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (isLoading) return;
      setErrorMsg(null);
      setPin((prev) => {
        if (prev.length >= PIN_LENGTH) return prev;
        const next = `${prev}${digit}`.slice(0, PIN_LENGTH);
        if (next.length === PIN_LENGTH) {
          void submitPinLogin(next);
        }
        return next;
      });
    },
    [isLoading, submitPinLogin]
  );

  const handleBackspace = useCallback(() => {
    if (isLoading) return;
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  }, [isLoading]);

  const triggerBiometric = useCallback(async () => {
    if (activeBiometricPromise) {
      return activeBiometricPromise;
    }
    if (
      isLoading ||
      useAuthStore.getState().isAuthenticated ||
      Date.now() - lastBiometricSuccessAt < BIOMETRIC_COOLDOWN_MS
    ) {
      return;
    }

    const run = async () => {
      setErrorMsg(null);
      const setBiometricActive = useUiStore.getState().setIsBiometricPromptActive;

      try {
        if (!biometricAvailable && !ENV.USE_MOCK_API) {
          setErrorMsg('Biometrik tidak tersedia di perangkat ini. Gunakan PIN.');
          return;
        }

        const deviceId = await secureStorage.getOrCreateDeviceId();
        let bioToken = await secureStorage.getBiometricToken();
        if (!bioToken && !ENV.USE_MOCK_API) {
          setErrorMsg('Masuk dengan PIN 1× dulu untuk mengaktifkan biometrik perangkat.');
          return;
        }

        if (biometricAvailable) {
          setBiometricActive(true);
          const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Login ke wondr by BNI',
            cancelLabel: 'Gunakan PIN',
            disableDeviceFallback: true,
          });
          setBiometricActive(false);

          if (!result.success) {
            return;
          }
          lastBiometricSuccessAt = Date.now();
        }

        setIsLoading(true);
        // Provision mock biometric token when running in local mock mode
        if (!bioToken) {
          bioToken = `bio-bound-${deviceId}-${Date.now()}`;
          await secureStorage.setBiometricToken(bioToken);
        }

        const session = await apiService.biometricLogin({
          deviceId,
          biometricToken: bioToken,
        });
        await setSession(session);
        onSuccess?.();
      } catch (err) {
        lastBiometricSuccessAt = 0;
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Autentikasi biometrik gagal. Silakan masukkan PIN.';
        showToast(msg, 'error');
      } finally {
        setBiometricActive(false);
        setIsLoading(false);
        activeBiometricPromise = null;
      }
    };

    activeBiometricPromise = run();
    return activeBiometricPromise;
  }, [biometricAvailable, isLoading, onSuccess, setSession, showToast]);

  const clearPin = useCallback(() => setPin(''), []);

  return {
    pin,
    isLoading,
    errorMsg,
    biometricAvailable,
    handleDigit,
    handleBackspace,
    triggerBiometric,
    clearPin,
  };
}
