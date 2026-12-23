import { useCallback, useState } from 'react';
import * as Location from 'expo-location';
import { FALLBACK_LOCATION, type LatLng } from '../utils/branchLocations';

/**
 * - `ask`: nothing requested yet; the screen explains why before the OS dialog (UU PDP).
 * - `locating`: permission granted, reading GPS.
 * - `granted`: `position` is the phone's own position.
 * - `fallback`: denied, skipped or GPS failed; `position` is Jakarta Pusat.
 */
export type LocationState = 'ask' | 'locating' | 'granted' | 'fallback';

const GPS_TIMEOUT_MS = 8000;

/** Foreground-only location. The position stays on the phone: it is never sent anywhere. */
export function useUserLocation() {
  const [state, setState] = useState<LocationState>('ask');
  const [position, setPosition] = useState<LatLng>(FALLBACK_LOCATION);

  const applyFallback = useCallback(() => {
    setPosition(FALLBACK_LOCATION);
    setState('fallback');
  }, []);

  const request = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        applyFallback();
        return;
      }
      setState('locating');
      // An emulator or a phone indoors may never get a fix: give up after a few seconds.
      const fix = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), GPS_TIMEOUT_MS)),
      ]);
      const last = fix ?? (await Location.getLastKnownPositionAsync());
      if (!last) {
        applyFallback();
        return;
      }
      setPosition({ lat: last.coords.latitude, lng: last.coords.longitude });
      setState('granted');
    } catch {
      applyFallback();
    }
  }, [applyFallback]);

  return { state, position, request, skip: applyFallback };
}
