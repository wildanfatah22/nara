/**
 * Product switches for features that exist in code but are hidden from users for now.
 * Flip a flag back to `true` to restore every entry point at once.
 */
export const FEATURES = {
  /** AI Privacy Vault (UU PDP consent toggles). Hidden until the flow is reviewed. */
  privacyVault: false,
  /** QRIS scan & pay. The live QRIS backend is not ready, so every entry shows "Segera Hadir". */
  qris: false,
  /**
   * Black out PIN and login screens in screenshots and screen recordings (FLAG_SECURE).
   * Off for the demo build so every screen can be recorded; turn back on for production.
   */
  screenCaptureGuard: false,
} as const;
