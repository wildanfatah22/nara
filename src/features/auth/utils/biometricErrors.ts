/**
 * True when the user closed the biometric dialog (cancel / "Gunakan Password"), as opposed to a
 * lockout or another failure. expo-secure-store reports both as plain errors: Android says
 * "User canceled the authentication", iOS "User canceled the operation."
 * shortcut: string matching on expo-secure-store messages, recheck if the library changes them.
 */
export function isBiometricCancel(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /cancel/i.test(message);
}
