import { useEffect, useId } from 'react';
import { allowScreenCaptureAsync, preventScreenCaptureAsync } from 'expo-screen-capture';
import { FEATURES } from '@/config/features';

/**
 * Blocks screenshots and screen recording (Android FLAG_SECURE, iOS capture guard) while the
 * screen is mounted. Off when `FEATURES.screenCaptureGuard` is false, so demo recordings show
 * every screen.
 */
export function useScreenCaptureGuard(): void {
  const key = useId();

  useEffect(() => {
    if (!FEATURES.screenCaptureGuard) {
      // The native flag outlives a JS reload, so an older bundle can leave the screen blacked
      // out. Clear it explicitly while the guard is off.
      allowScreenCaptureAsync(key).catch(() => undefined);
      return;
    }
    preventScreenCaptureAsync(key).catch(() => undefined);
    return () => {
      allowScreenCaptureAsync(key).catch(() => undefined);
    };
  }, [key]);
}
