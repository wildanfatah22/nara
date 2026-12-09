import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { easeOutCubic } from '../utils/wrappedPresentation';

interface CountUpOptions {
  durationMs?: number;
  decimals?: number;
}

/**
 * Display-only count-up from 0 to `target` (the value is always the API's number; this never
 * derives a figure). Jumps straight to `target` when the OS "reduce motion" setting is on.
 * Resets to 0 while `enabled` is false so the animation replays on the next reveal.
 */
export function useCountUp(
  target: number,
  enabled: boolean,
  { durationMs = 1100, decimals = 0 }: CountUpOptions = {}
): number {
  const [value, setValue] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabledFlag) => {
        if (active) setReduceMotion(enabledFlag);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Rewind while hidden so the count replays on the next reveal.
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (enabled !== wasEnabled) {
    setWasEnabled(enabled);
    if (!enabled) setValue(0);
  }

  const skipAnimation = reduceMotion || durationMs <= 0;

  useEffect(() => {
    if (!enabled || skipAnimation) return;

    const factor = Math.pow(10, decimals);
    const startedAt = Date.now();
    let frame = 0;

    const tick = () => {
      const t = (Date.now() - startedAt) / durationMs;
      if (t >= 1) {
        setValue(target);
        return;
      }
      setValue(Math.round(target * easeOutCubic(t) * factor) / factor);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [decimals, durationMs, enabled, skipAnimation, target]);

  if (!enabled) return 0;
  return skipAnimation ? target : value;
}
