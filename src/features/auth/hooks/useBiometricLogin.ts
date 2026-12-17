import { useCallback, useEffect, useRef, useState } from 'react';
import { apiService } from '@/services';
import { ApiClientError } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { secureStorage } from '@/utils/secureStorage';
import { isBiometricCancel } from '../utils/biometricErrors';
import { isBiometricReady, withBiometricDialog } from '../utils/biometricPrompt';

/**
 * - `success`: logged in, the navigator switches to the Dashboard by itself.
 * - `use_password`: no sensor, the user cancelled the dialog, or the scan failed / the sensor
 *   locked out (that last case is already shown as a toast).
 * - `not_enrolled`: biometric login was never activated on this device.
 * - `revoked`: the activation no longer works (the server forgot this device, or the OS dropped
 *   the key because a fingerprint was added or removed). Already shown as a toast.
 * - `error`: network or server failure, already shown as a toast.
 */
export type BiometricLoginOutcome =
  'success' | 'use_password' | 'not_enrolled' | 'revoked' | 'error';

const REVOKED_MESSAGE =
  'Login sidik jari perlu diaktifkan ulang. Masuk dengan password, nanti kami tawarkan lagi.';
const SCAN_FAILED_MESSAGE = 'Sidik jari tidak dikenali. Coba lagi atau masuk dengan password.';

function logFailure(reason: string, err?: unknown) {
  if (__DEV__) console.warn('[biometric]', reason, err ?? '');
}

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
    // Show the fingerprint option only once biometric login was activated in this app.
    void Promise.all([isBiometricReady(), secureStorage.hasBiometricToken()]).then(
      ([ready, activated]) => {
        if (active) setIsAvailable(ready && activated);
      }
    );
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

      const revoke = async (reason: string, err?: unknown): Promise<BiometricLoginOutcome> => {
        logFailure(reason, err);
        await secureStorage.clearBiometricToken();
        if (mountedRef.current) setIsAvailable(false);
        showToast(REVOKED_MESSAGE, 'error');
        return 'revoked';
      };

      try {
        let token: string | null;
        try {
          // The fingerprint dialog: the Keystore releases the token only after a match.
          token = await withBiometricDialog(() =>
            secureStorage.readBiometricToken('Login ke wondr by BNI')
          );
        } catch (err) {
          if (isBiometricCancel(err)) return 'use_password';
          logFailure('scan failed', err);
          showToast(SCAN_FAILED_MESSAGE, 'error');
          return 'use_password';
        }
        if (!token) return revoke('device key dropped by the OS');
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
          return revoke(`server rejected the token (${err.code})`);
        }
        logFailure('login request failed', err);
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
