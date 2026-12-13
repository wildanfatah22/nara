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
let activePrompt: Promise<boolean> | null = null;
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
 * Opens the OS biometric dialog once. Concurrent callers share the same dialog. Resolves false
 * when the user picks the cancel button, dismisses it, or the sensor locks out.
 */
export function promptBiometric(options: {
  promptMessage: string;
  cancelLabel: string;
}): Promise<boolean> {
  if (activePrompt) return activePrompt;
  holdPromptFlag();
  activePrompt = LocalAuthentication.authenticateAsync({
    promptMessage: options.promptMessage,
    cancelLabel: options.cancelLabel,
    disableDeviceFallback: true,
  })
    .then((result) => result.success)
    .catch(() => false)
    .finally(() => {
      activePrompt = null;
      releasePromptFlagLater();
    });
  return activePrompt;
}

/** Closes a dialog left open by a screen that is going away. */
export function cancelBiometricPrompt(): void {
  if (!activePrompt) return;
  void LocalAuthentication.cancelAuthenticate().catch(() => undefined);
}

export function newBiometricToken(deviceId: string): string {
  return `bio-bound-${deviceId}-${Date.now()}`;
}
