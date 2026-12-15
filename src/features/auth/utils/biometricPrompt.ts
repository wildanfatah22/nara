import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import { useUiStore } from '@/store/uiStore';
import { secureStorage } from '@/utils/secureStorage';

/**
 * How long the "OS prompt active" flag outlives the prompt. On Android the prompt can report
 * `background` / focus changes slightly after `authenticateAsync` resolves; clearing the flag
 * immediately let the privacy cover pop up and cancel / re-trigger the prompt.
 */
const FLAG_RELEASE_MS = 1500;

let flagReleaseTimer: ReturnType<typeof setTimeout> | null = null;
let legacyTokenDropped = false;

function holdPromptFlag() {
  if (flagReleaseTimer) {
    clearTimeout(flagReleaseTimer);
    flagReleaseTimer = null;
  }
  useUiStore.getState().setIsBiometricPromptActive(true);
}

function releasePromptFlagLater() {
  if (flagReleaseTimer) clearTimeout(flagReleaseTimer);
  flagReleaseTimer = setTimeout(() => {
    flagReleaseTimer = null;
    useUiStore.getState().setIsBiometricPromptActive(false);
  }, FLAG_RELEASE_MS);
}

/** True when the device has a biometric sensor with at least one enrolled finger/face. */
export async function isBiometricReady(): Promise<boolean> {
  if (!legacyTokenDropped) {
    legacyTokenDropped = true;
    // Older builds stored an auth-bound token whose reads opened extra fingerprint dialogs.
    void secureStorage.dropLegacyBiometricToken();
  }
  try {
    const [hasHardware, isEnrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hasHardware && isEnrolled;
  } catch {
    return false;
  }
}

/**
 * Runs something that opens an OS biometric dialog (LocalAuthentication or an auth-bound
 * SecureStore read/write) while the privacy cover is held off: the cover stealing focus makes
 * Android cancel the dialog.
 */
export async function withBiometricDialog<T>(open: () => Promise<T>): Promise<T> {
  holdPromptFlag();
  try {
    return await open();
  } finally {
    releasePromptFlagLater();
  }
}

/** Plain yes/no biometric check (iOS activation: a Keychain write does not prompt there). */
export function promptBiometric(promptMessage: string): Promise<boolean> {
  return withBiometricDialog(() =>
    LocalAuthentication.authenticateAsync({ promptMessage, disableDeviceFallback: true })
      .then((result) => result.success)
      .catch(() => false)
  );
}

/** Random, unguessable token; the server only keeps its hash. */
export function newBiometricToken(): string {
  return Crypto.randomUUID();
}
