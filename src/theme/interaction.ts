/**
 * Shared press feedback, so every Pressable dims the same way.
 * Plain objects (not StyleSheet.create) keep the theme importable from Node tests.
 */
export const interaction = {
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.5 },
} as const;
