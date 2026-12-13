import { useCallback, useState } from 'react';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import { ApiClientError } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { secureStorage } from '@/utils/secureStorage';
import { PIN_LENGTH, validatePin } from '@/utils/validators';
import { isBiometricReady } from '../utils/biometricPrompt';

/**
 * The login screen says "password" like wondr, but the demo backend only knows the 6-digit PIN
 * (`USER_CREDENTIALS.pin_hash`), so the field value is sent as `pin`. Copy speaks of "password".
 */
function loginErrorMessage(err: unknown): string {
  if (!(err instanceof ApiClientError)) return 'Gagal masuk. Silakan coba kembali.';
  if (err.code === 'INVALID_CREDENTIALS') return 'Password salah. Periksa lagi lalu coba kembali.';
  if (err.code === 'PIN_LOCKED') {
    return 'Terlalu banyak percobaan. Akun dikunci sementara, coba lagi dalam 15 menit.';
  }
  return err.message;
}

/**
 * After a password login: a device that already has a biometric token re-enrolls it silently
 * (keeps a new server in sync); a device without one gets the activation sheet on the Dashboard.
 */
async function syncBiometricAfterPasswordLogin(deviceId: string): Promise<void> {
  if (!(await isBiometricReady())) return;
  const token = await secureStorage.getBiometricToken();
  if (!token) {
    useUiStore.getState().setBiometricOfferPending(true);
    return;
  }
  try {
    await apiService.enrollBiometric({ deviceId, biometricToken: token });
  } catch {
    // Non-blocking: the session is already open; biometric login falls back to password.
  }
}

export function useAuthActions(onSuccess?: () => void) {
  const setSession = useAuthStore((s) => s.setSession);

  const [password, setPasswordState] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const submitPinLogin = useCallback(
    async (enteredPin: string) => {
      if (!validatePin(enteredPin)) {
        setErrorMsg('Pastikan password yang dimasukkan sesuai kriteria.');
        return;
      }
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const deviceId = await secureStorage.getOrCreateDeviceId();
        const email = (await secureStorage.getLastIdentifier()) ?? ENV.DEFAULT_LOGIN_IDENTIFIER;
        const session = await apiService.login({
          email,
          pin: enteredPin,
          deviceId,
        });
        await secureStorage.setLastIdentifier(email);
        await setSession(session);
        void syncBiometricAfterPasswordLogin(deviceId);
        setPasswordState('');
        onSuccess?.();
      } catch (err) {
        setErrorMsg(loginErrorMessage(err));
        setPasswordState('');
      } finally {
        setIsLoading(false);
      }
    },
    [onSuccess, setSession]
  );

  const setPassword = useCallback((text: string) => {
    setErrorMsg(null);
    setPasswordState(text.slice(0, PIN_LENGTH));
  }, []);

  const submitPassword = useCallback(() => {
    if (isLoading) return;
    void submitPinLogin(password);
  }, [isLoading, password, submitPinLogin]);

  const clearPassword = useCallback(() => setPasswordState(''), []);

  return {
    password,
    isLoading,
    errorMsg,
    setPassword,
    submitPassword,
    clearPassword,
  };
}
