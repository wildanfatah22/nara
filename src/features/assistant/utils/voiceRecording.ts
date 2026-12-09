/** Voice commands are short; a cap keeps uploads small and speech-to-text within the server's time limit. */
export const MAX_VOICE_DURATION_SEC = 30;
/** Show an auto-stop countdown during the last few seconds. */
export const AUTO_STOP_WARNING_SEC = 5;

/** `mm:ss`, never negative. */
export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const secs = (safe % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export interface RecordingCountdown {
  secondsLeft: number;
  /** True during the last `AUTO_STOP_WARNING_SEC` seconds before the auto-stop. */
  isNearLimit: boolean;
}

export function getRecordingCountdown(elapsedSec: number): RecordingCountdown {
  const secondsLeft = Math.max(0, MAX_VOICE_DURATION_SEC - Math.floor(elapsedSec));
  return { secondsLeft, isNearLimit: secondsLeft <= AUTO_STOP_WARNING_SEC };
}

/** Length sent to the backend: whole seconds, at least 1, never above the cap. */
export function recordedDurationSec(durationMillis: number): number {
  return Math.min(MAX_VOICE_DURATION_SEC, Math.max(1, Math.round(durationMillis / 1000)));
}

/** Screen-reader text for the recording status line. */
export function describeRecordingStatus(countdown: RecordingCountdown): string {
  return countdown.isNearLimit
    ? `Berhenti otomatis dalam ${countdown.secondsLeft} dtk`
    : 'Sedang merekam audio...';
}
