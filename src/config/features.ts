/**
 * Product switches for features that exist in code but are hidden from users for now.
 * Flip a flag back to `true` to restore every entry point at once.
 */
export const FEATURES = {
  /** AI Privacy Vault (UU PDP consent toggles). Hidden until the flow is reviewed. */
  privacyVault: false,
} as const;
