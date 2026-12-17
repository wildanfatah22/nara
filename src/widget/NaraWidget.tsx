import React from 'react';
import { FlexWidget, ImageWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { WIDGET_LINKS } from '@/app/navigation/deepLinks';
import { colors } from '@/theme';

/** lucide icons (message-circle, mic, send, scan-qr-code), drawn white for the orange card. */
function icon(body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

const SHORTCUTS = [
  {
    label: 'Tanya NARA',
    uri: WIDGET_LINKS.chat,
    svg: icon(
      '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>'
    ),
  },
  {
    label: 'Suara',
    uri: WIDGET_LINKS.voice,
    svg: icon(
      '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>'
    ),
  },
  {
    label: 'Transfer',
    uri: WIDGET_LINKS.transfer,
    svg: icon(
      '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>'
    ),
  },
  {
    label: 'QRIS',
    uri: WIDGET_LINKS.qris,
    svg: icon(
      '<path d="M17 12v4a1 1 0 0 1-1 1h-4"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M17 8V7"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M7 17h.01"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="5" height="5" rx="1"/>'
    ),
  },
] as const;

/**
 * 4x1 home-screen widget: NARA plus four shortcuts. Shows no balance or history, since the home
 * screen is visible to anyone holding the phone; each button only opens the app.
 */
export function NaraWidget() {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: WIDGET_LINKS.chat }}
      accessibilityLabel="wondr NARA"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.brandOrange as `#${string}`,
        borderRadius: 20,
        paddingHorizontal: 8,
      }}
    >
      <ImageWidget
        image={require('../../assets/widget/nara-hello.png')}
        imageWidth={56}
        imageHeight={56}
      />
      <FlexWidget
        style={{
          flex: 1,
          height: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
        }}
      >
        {SHORTCUTS.map((shortcut) => (
          <FlexWidget
            key={shortcut.label}
            clickAction="OPEN_URI"
            clickActionData={{ uri: shortcut.uri }}
            accessibilityLabel={shortcut.label}
            style={{ alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4 }}
          >
            <SvgWidget svg={shortcut.svg} style={{ height: 24, width: 24 }} />
            <TextWidget
              text={shortcut.label}
              maxLines={1}
              style={{ fontSize: 11, color: '#FFFFFF', marginTop: 4, fontWeight: '600' }}
            />
          </FlexWidget>
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}
