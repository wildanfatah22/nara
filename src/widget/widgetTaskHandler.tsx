import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { NaraWidget } from './NaraWidget';

/** Draws the widget. Taps need no handling here: `OPEN_URI` opens the deep link natively. */
export async function widgetTaskHandler({ widgetAction, renderWidget }: WidgetTaskHandlerProps) {
  if (
    widgetAction === 'WIDGET_ADDED' ||
    widgetAction === 'WIDGET_UPDATE' ||
    widgetAction === 'WIDGET_RESIZED'
  ) {
    renderWidget(<NaraWidget />);
  }
}
