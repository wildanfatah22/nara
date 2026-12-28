import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { parseWidgetSnapshot, type WidgetSnapshot } from './snapshot';

const SNAPSHOT_KEY = 'nara.widget.snapshot';

export type WidgetState =
  | { kind: 'loading' }
  | { kind: 'locked' }
  | { kind: 'error' }
  | { kind: 'ready'; snapshot: WidgetSnapshot };

/**
 * Android-only, and Expo Go has no linked `react-native-android-widget` native module.
 * Check both Expo's execution environment and whether the native module is actually linked,
 * so Expo Go never logs noisy `[widget] save/clear failed` warnings.
 */
function hasLinkedWidgetModule(): boolean {
  if (Platform.OS !== 'android') return false;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return false;
  const turbo = TurboModuleRegistry?.get?.('AndroidWidget');
  const legacy = (NativeModules as Record<string, unknown> | undefined)?.AndroidWidget;
  return Boolean(turbo || legacy);
}

let widgetModuleAvailable: boolean | null = null;

export function isWidgetRuntimeSupported(): boolean {
  if (widgetModuleAvailable === null) {
    widgetModuleAvailable = hasLinkedWidgetModule();
  }
  return widgetModuleAvailable;
}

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
  if (!isWidgetRuntimeSupported()) return;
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
