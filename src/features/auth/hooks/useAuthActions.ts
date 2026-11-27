import { useCallback, useEffect, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import { ApiClientError } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { secureStorage } from '@/utils/secureStorage';
import { PIN_LENGTH, validatePin } from '@/utils/validators';

const DEVICE_ID = 'wondr-rn-device-001';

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
        const session = await apiService.login({
          identifier: 'nara.demo@example.com',
          pin: enteredPin,
          deviceId: DEVICE_ID,
        });
        await setSession(session);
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
    [onSuccess, setSession]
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
    if (isLoading) return;
    setErrorMsg(null);

    try {
      if (!biometricAvailable && !ENV.USE_MOCK_API) {
        setErrorMsg('Biometrik tidak tersedia di perangkat ini. Gunakan PIN.');
        return;
      }

      if (biometricAvailable) {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Login ke wondr by BNI',
          cancelLabel: 'Gunakan PIN',
          disableDeviceFallback: true,
        });
        if (!result.success) {
          return;
        }
      }

      setIsLoading(true);
      // Retrieve or provision device-bound biometric token in hardware-backed SecureStore
      let bioToken = await secureStorage.getBiometricToken();
      if (!bioToken) {
        bioToken = `bio-bound-${DEVICE_ID}-${Date.now()}`;
        await secureStorage.setBiometricToken(bioToken);
      }

      const session = await apiService.biometricLogin({
        deviceId: DEVICE_ID,
        biometricToken: bioToken,
      });
      await setSession(session);
      onSuccess?.();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Autentikasi biometrik gagal. Silakan masukkan PIN.';
      showToast(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [biometricAvailable, isLoading, onSuccess, setSession, showToast]);

  return {
    pin,
    isLoading,
    errorMsg,
    biometricAvailable,
    handleDigit,
    handleBackspace,
    triggerBiometric,
    clearPin: () => setPin(''),
  };
}
