import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { parseWidgetSnapshot, type WidgetSnapshot } from './snapshot';

const SNAPSHOT_KEY = 'nara.widget.snapshot';

export type WidgetState =
  | { kind: 'loading' }
  | { kind: 'locked' }
  | { kind: 'error' }
  | { kind: 'ready'; snapshot: WidgetSnapshot };

/** Android-only, and Expo Go has no widget native module (same guard as index.ts). */
const HAS_WIDGETS =
  Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

/** No snapshot means nobody is logged in on this device: the widget shows its locked state. */
export async function loadWidgetState(): Promise<WidgetState> {
  try {
    const snapshot = parseWidgetSnapshot(await AsyncStorage.getItem(SNAPSHOT_KEY));
    return snapshot ? { kind: 'ready', snapshot } : { kind: 'locked' };
  } catch {
    return { kind: 'error' };
  }
}

/** Redraws every placed NARA widget with `state`. */
async function redrawWidgets(state: WidgetState): Promise<void> {
  if (!HAS_WIDGETS) return;
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { requestWidgetUpdate } = require('react-native-android-widget');
  const { NARA_WIDGET_NAMES, renderNaraWidget } = require('./NaraWidget');
  /* eslint-enable @typescript-eslint/no-require-imports */
  await Promise.all(
    (NARA_WIDGET_NAMES as string[]).map((widgetName) =>
      requestWidgetUpdate({ widgetName, renderWidget: () => renderNaraWidget(widgetName, state) })
    )
  );
}

export async function saveWidgetSnapshot(snapshot: WidgetSnapshot): Promise<void> {
  try {
    await AsyncStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
    await redrawWidgets({ kind: 'ready', snapshot });
  } catch (err) {
    if (__DEV__) console.warn('[widget] save failed', err);
  }
}

export async function clearWidgetSnapshot(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SNAPSHOT_KEY);
    await redrawWidgets({ kind: 'locked' });
  } catch (err) {
    if (__DEV__) console.warn('[widget] clear failed', err);
  }
}
