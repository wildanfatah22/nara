import { useCallback, useEffect, useRef, useState } from 'react';
import { apiService } from '@/services';
import { ApiClientError } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { secureStorage } from '@/utils/secureStorage';
import { isBiometricReady, withBiometricDialog } from '../utils/biometricPrompt';

/**
 * - `success`: logged in, the navigator switches to the Dashboard by itself.
 * - `use_password`: no sensor, or the user cancelled the dialog / the sensor locked out.
 * - `not_enrolled`: never activated here, the server forgot this device, or the OS dropped the
 *   key because a fingerprint was added or removed.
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

  useEffect(() => {
    mountedRef.current = true;
    let active = true;
    void isBiometricReady().then((ready) => {
      if (active) setIsAvailable(ready);
    });
    return () => {
      active = false;
      mountedRef.current = false;
    };
  }, []);

  const loginWithBiometric = useCallback((): Promise<BiometricLoginOutcome> => {
    if (activeLogin) return activeLogin;

    const run = async (): Promise<BiometricLoginOutcome> => {
      if (useAuthStore.getState().isAuthenticated) return 'success';
      if (!(await isBiometricReady())) return 'use_password';

      if (!(await secureStorage.hasBiometricToken())) return 'not_enrolled';
      const deviceId = await secureStorage.getOrCreateDeviceId();

      try {
        let token: string | null;
        try {
          // The fingerprint dialog: the Keystore releases the token only after a match.
          token = await withBiometricDialog(() =>
            secureStorage.readBiometricToken('Login ke wondr by BNI')
          );
        } catch {
          return 'use_password';
        }
        if (!token) {
          await secureStorage.clearBiometricToken();
          return 'not_enrolled';
        }
        if (!mountedRef.current) return 'use_password';
        // Loader only after the OS dialog closes, so it never shows behind the dialog.
        setIsBusy(true);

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
