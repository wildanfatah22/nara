/**
 * Session-scoped guard for the automatic biometric prompt on the login screen.
 *
 * The OS fingerprint dialog must open at most once automatically per login session:
 * remounting the login screen (modal re-open, back navigation, AppState churn) must not
 * re-trigger it, and once the user dismisses it only the explicit button may open it again.
 * Kept free of React / store imports so it is trivially testable and cycle-free.
 */

let hasAutoPrompted = false;
let userDeclined = false;

/** Returns true only the first time per session, and never after the user declined. */
export function consumeAutoBiometricPrompt(): boolean {
  if (hasAutoPrompted || userDeclined) return false;
  hasAutoPrompted = true;
  return true;
}

/** Call when the OS prompt ends without success (cancelled, system-cancelled, failed). */
export function markBiometricDeclined(): void {
  userDeclined = true;
}

/** Call on logout / local session clear so the next login can auto-prompt once again. */
export function resetBiometricSession(): void {
  hasAutoPrompted = false;
  userDeclined = false;
}
