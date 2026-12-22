'use no memo'; // React Compiler adds hooks; widgets are rendered without React hooks.
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { RETRY_ACTION, renderNaraWidget } from './NaraWidget';
import { loadWidgetState } from './widgetStore';

/**
 * Draws the widget: a skeleton first, then the state the app last saved. Shortcut taps need no
 * handling here (`OPEN_URI` opens the deep link natively); only "Coba lagi" comes back here.
 */
export async function widgetTaskHandler({
  widgetInfo,
  widgetAction,
  clickAction,
  renderWidget,
}: WidgetTaskHandlerProps) {
  if (widgetAction === 'WIDGET_DELETED') return;
  if (widgetAction === 'WIDGET_CLICK' && clickAction !== RETRY_ACTION) return;

  const loading = renderNaraWidget(widgetInfo.widgetName, { kind: 'loading' });
  if (!loading) return;
  renderWidget(loading);
  const widget = renderNaraWidget(widgetInfo.widgetName, await loadWidgetState());
  if (widget) renderWidget(widget);
}
