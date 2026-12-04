import { useCallback, useEffect, useRef, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import { ApiClientError } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { secureStorage } from '@/utils/secureStorage';
import { PIN_LENGTH, validatePin } from '@/utils/validators';
import { markBiometricDeclined } from '../utils/biometricSession';

const BIOMETRIC_COOLDOWN_MS = 2500;
/**
 * How long the "OS prompt active" flag outlives the prompt. On Android the prompt can report
 * `background` / focus changes slightly after `authenticateAsync` resolves; clearing the flag
 * immediately let the privacy cover pop up and cancel / re-trigger the prompt.
 */
const BIOMETRIC_FLAG_RELEASE_MS = 1500;

let activeBiometricPromise: Promise<void> | null = null;
let lastBiometricSuccessAt = 0;
let flagReleaseTimer: ReturnType<typeof setTimeout> | null = null;

function cancelBiometricFlagRelease() {
  if (flagReleaseTimer) {
    clearTimeout(flagReleaseTimer);
    flagReleaseTimer = null;
  }
}

function scheduleBiometricFlagRelease() {
  cancelBiometricFlagRelease();
  flagReleaseTimer = setTimeout(() => {
    flagReleaseTimer = null;
    useUiStore.getState().setIsBiometricPromptActive(false);
  }, BIOMETRIC_FLAG_RELEASE_MS);
}

export function useAuthActions(onSuccess?: () => void) {
  const setSession = useAuthStore((s) => s.setSession);
  const showToast = useUiStore((s) => s.showToast);

  const [pin, setPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [isPrompting, setIsPrompting] = useState(false);
  const mountedRef = useRef(true);
  const promptOpenRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // Do not leave a stale OS dialog behind when the login screen goes away
      // (e.g. it would otherwise appear over the Dashboard after PIN login).
      if (promptOpenRef.current) {
        promptOpenRef.current = false;
        void LocalAuthentication.cancelAuthenticate().catch(() => undefined);
      }
    };
  }, []);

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
          // Re-check after the awaits above: the screen may be gone or the user already logged in.
          if (!mountedRef.current || useAuthStore.getState().isAuthenticated) {
            return;
          }

          cancelBiometricFlagRelease();
          setBiometricActive(true);
          promptOpenRef.current = true;
          setIsPrompting(true);
          let result: LocalAuthentication.LocalAuthenticationResult;
          try {
            result = await LocalAuthentication.authenticateAsync({
              promptMessage: 'Login ke wondr by BNI',
              cancelLabel: 'Gunakan PIN',
              disableDeviceFallback: true,
            });
          } finally {
            promptOpenRef.current = false;
            if (mountedRef.current) setIsPrompting(false);
            scheduleBiometricFlagRelease();
          }

          if (!result.success) {
            // Cancelled / system-cancelled / failed: from now on only the button may re-open it.
            markBiometricDeclined();
            return;
          }
          if (!mountedRef.current || useAuthStore.getState().isAuthenticated) {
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
        scheduleBiometricFlagRelease();
        if (mountedRef.current) setIsLoading(false);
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
    isPrompting,
    handleDigit,
    handleBackspace,
    triggerBiometric,
    clearPin,
  };
}
