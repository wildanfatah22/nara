/**
 * Whether coming back to the app should end the session. Only time spent away from the app counts:
 * a user who spends 10 minutes on the transfer or chat screens and briefly switches apps stays
 * signed in. `backgroundedAt` is null when the app never left the foreground.
 */
export function shouldLogoutOnResume(
  backgroundedAt: number | null,
  now: number,
  idleTimeoutMs: number
): boolean {
  if (backgroundedAt === null) return false;
  return now - backgroundedAt > idleTimeoutMs;
}
