import { useCallback, useEffect, useRef, useState } from 'react';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import { ApiClientError } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { secureStorage } from '@/utils/secureStorage';
import {
  cancelBiometricPrompt,
  isBiometricReady,
  newBiometricToken,
  promptBiometric,
} from '../utils/biometricPrompt';

/**
 * - `success`: logged in, the navigator switches to the Dashboard by itself.
 * - `use_password`: no sensor, or the user chose "Gunakan Password" / dismissed the dialog.
 * - `not_enrolled`: biometric login was never activated for this device.
 * - `error`: network or server failure, already shown as a toast.
 */
export type BiometricLoginOutcome = 'success' | 'use_password' | 'not_enrolled' | 'error';

let activeLogin: Promise<BiometricLoginOutcome> | null = null;

export function useBiometricLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  const showToast = useUiStore((s) => s.showToast);
  const [isAvailable, setIsAvailable] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const mountedRef = useRef(true);
  const startedPromptRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    let active = true;
    void isBiometricReady().then((ready) => {
      if (active) setIsAvailable(ready);
    });
    return () => {
      active = false;
      mountedRef.current = false;
      // Never leave this screen's dialog floating over the next screen.
      if (startedPromptRef.current) cancelBiometricPrompt();
    };
  }, []);

  const loginWithBiometric = useCallback((): Promise<BiometricLoginOutcome> => {
    if (activeLogin) return activeLogin;

    const run = async (): Promise<BiometricLoginOutcome> => {
      if (useAuthStore.getState().isAuthenticated) return 'success';
      if (!(await isBiometricReady())) return 'use_password';

      const deviceId = await secureStorage.getOrCreateDeviceId();
      let token = await secureStorage.getBiometricToken();
      if (!token && !ENV.USE_MOCK_API) return 'not_enrolled';

      startedPromptRef.current = true;
      try {
        const approved = await promptBiometric({
          promptMessage: 'Login ke wondr by BNI',
          cancelLabel: 'Gunakan Password',
        });
        startedPromptRef.current = false;
        if (!approved || !mountedRef.current) return 'use_password';
        // Loader only after the OS dialog closes, so it never shows behind the dialog.
        setIsBusy(true);

        if (!token) {
          // Mock mode only: provision a local token so the demo works without a PIN login first.
          token = newBiometricToken(deviceId);
          await secureStorage.setBiometricToken(token);
        }
        const session = await apiService.biometricLogin({ deviceId, biometricToken: token });
        await setSession(session);
        return 'success';
      } catch (err) {
        if (
          err instanceof ApiClientError &&
          (err.code === 'BIOMETRIC_DEVICE_NOT_ENROLLED' || err.code === 'INVALID_BIOMETRIC_TOKEN')
        ) {
          // The server no longer knows this device; the next password login offers it again.
          await secureStorage.clearBiometricToken();
          return 'not_enrolled';
        }
        showToast(
          err instanceof ApiClientError
            ? err.message
            : 'Login biometrik gagal. Silakan masuk dengan password.',
          'error'
        );
        return 'error';
      } finally {
        startedPromptRef.current = false;
        if (mountedRef.current) setIsBusy(false);
      }
    };

    activeLogin = run().finally(() => {
      activeLogin = null;
    });
    return activeLogin;
  }, [setSession, showToast]);

  return { isAvailable, isBusy, loginWithBiometric };
}
