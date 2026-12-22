'use no memo'; // React Compiler adds hooks; widgets are rendered without React hooks.
import React from 'react';
import {
  FlexWidget,
  ImageWidget,
  OverlapWidget,
  SvgWidget,
  TextWidget,
} from 'react-native-android-widget';
import { APP_LINK_PREFIX, WIDGET_LINKS, naraPromptLink } from '@/app/navigation/deepLinks';
import { colors, naraColors } from '@/theme';
import type { WidgetSnapshot } from './snapshot';
import type { WidgetState } from './widgetStore';

// Home-screen widgets for docs/Widget NARA.html. Balance stays masked and every tap only opens
// the app, since the home screen is visible to anyone holding the phone.

type Hex = `#${string}`;
const hex = (value: string) => value as Hex;

const MASCOT = require('../../assets/widget/nara-hello.png');

/** lucide icon paths, stroked in `color`. */
const ICONS = {
  transfer:
    '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  qris: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  eyeOff:
    '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  alert:
    '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  retry: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
} as const;

/** Custom click action: the task handler redraws the widget when it sees it. */
export const RETRY_ACTION = 'RETRY';

type WidgetSize = 'small' | 'medium' | 'large';

/** Widget names from app.json, with the layout each one uses. */
const WIDGET_SIZES: Record<string, WidgetSize> = {
  NaraSmall: 'small',
  NaraMedium: 'medium',
  NaraLarge: 'large',
};
export const NARA_WIDGET_NAMES = Object.keys(WIDGET_SIZES);

function Icon({
  name,
  color,
  size = 20,
}: {
  name: keyof typeof ICONS;
  color: string;
  size?: number;
}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return <SvgWidget svg={svg} style={{ width: size, height: size }} />;
}

/**
 * White card with a soft drop shadow. Widgets have no elevation, so the shadow is two faint
 * layers peeking out below the card, kept inside the widget bounds the launcher clips to.
 */
function Card({ padding, children }: { padding: number; children: React.ReactNode }) {
  return (
    <OverlapWidget style={{ width: 'match_parent', height: 'match_parent' }}>
      <FlexWidget
        style={{
          width: 'match_parent',
          height: 'match_parent',
          marginTop: 6,
          marginHorizontal: 1,
          borderRadius: 25,
          backgroundColor: 'rgba(0, 0, 0, 0.06)',
        }}
      />
      <FlexWidget
        style={{
          width: 'match_parent',
          height: 'match_parent',
          marginTop: 3,
          marginBottom: 2,
          marginHorizontal: 2,
          borderRadius: 24,
          backgroundColor: 'rgba(0, 0, 0, 0.08)',
        }}
      />
      <FlexWidget
        style={{
          width: 'match_parent',
          height: 'match_parent',
          marginBottom: 6,
          marginHorizontal: 2,
          flexDirection: 'column',
          backgroundColor: hex(colors.bgPrimary),
          borderRadius: 24,
          padding,
        }}
      >
        {children}
      </FlexWidget>
    </OverlapWidget>
  );
}

function MascotBadge({ size = 44 }: { size?: number }) {
  return (
    <FlexWidget
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: hex(naraColors.ivory),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ImageWidget
        image={MASCOT}
        imageWidth={Math.round(size * 0.82)}
        imageHeight={Math.round(size * 0.82)}
      />
    </FlexWidget>
  );
}

function Title({ text }: { text: string }) {
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      style={{ fontSize: 16, fontWeight: '600', color: hex(colors.textPrimary) }}
    />
  );
}

function Subtitle({ text, maxLines = 1 }: { text: string; maxLines?: number }) {
  return (
    <TextWidget
      text={text}
      maxLines={maxLines}
      truncate="END"
      style={{ fontSize: 12, marginTop: 2, color: hex(colors.textSecondary) }}
    />
  );
}

function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: WIDGET_LINKS.chat }}
      style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}
    >
      <MascotBadge />
      <FlexWidget style={{ flex: 1, marginLeft: 12, flexDirection: 'column' }}>
        <Title text={title} />
        <Subtitle text={subtitle} />
      </FlexWidget>
    </FlexWidget>
  );
}

/** Tanya NARA, Transfer and QRIS: the three shortcuts every size shares. */
const SHORTCUTS = [
  {
    label: 'Tanya NARA',
    uri: WIDGET_LINKS.chat,
    background: colors.naraTileTeal,
    color: colors.textPrimary,
    icon: null,
  },
  {
    label: 'Transfer',
    uri: WIDGET_LINKS.transfer,
    background: colors.tileBlue,
    color: colors.textPrimary,
    icon: 'transfer',
  },
  {
    label: 'QRIS',
    uri: WIDGET_LINKS.qris,
    background: colors.surfaceDark,
    color: colors.bgPrimary,
    icon: 'qris',
  },
] as const;

type Shortcut = (typeof SHORTCUTS)[number];

function Tile({
  shortcut,
  radius,
  fontSize,
  marginLeft,
}: {
  shortcut: Shortcut;
  radius: number;
  fontSize: number;
  marginLeft: number;
}) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: shortcut.uri }}
      accessibilityLabel={shortcut.label}
      style={{
        flex: 1,
        height: 'match_parent',
        marginLeft,
        borderRadius: radius,
        backgroundColor: hex(shortcut.background),
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {shortcut.icon ? (
        <Icon name={shortcut.icon} color={shortcut.color} />
      ) : (
        <ImageWidget image={MASCOT} imageWidth={24} imageHeight={24} />
      )}
      <TextWidget
        text={shortcut.label}
        maxLines={1}
        style={{ fontSize, fontWeight: '600', marginTop: 4, color: hex(shortcut.color) }}
      />
    </FlexWidget>
  );
}

function TileRow() {
  return (
    <FlexWidget style={{ flex: 1, width: 'match_parent', flexDirection: 'row', marginTop: 12 }}>
      {SHORTCUTS.map((shortcut, index) => (
        <Tile
          key={shortcut.label}
          shortcut={shortcut}
          radius={20}
          fontSize={12}
          marginLeft={index === 0 ? 0 : 8}
        />
      ))}
    </FlexWidget>
  );
}

/** 4x2: greeting plus the three shortcuts. */
function MediumReady() {
  return (
    <Card padding={16}>
      <Header title="Sahabat Wondr" subtitle="Mau transfer, bayar QRIS, atau tanya saldo?" />
      <TileRow />
    </Card>
  );
}

/** 2x2: a wide Tanya NARA button over Transfer and QRIS. */
function SmallReady() {
  const [nara, ...rest] = SHORTCUTS;
  return (
    <Card padding={14}>
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: nara.uri }}
        accessibilityLabel={nara.label}
        style={{
          flex: 1,
          width: 'match_parent',
          borderRadius: 20,
          backgroundColor: hex(nara.background),
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 12,
        }}
      >
        <ImageWidget image={MASCOT} imageWidth={40} imageHeight={40} />
        <TextWidget
          text={'Tanya\nNARA'}
          maxLines={2}
          style={{ fontSize: 14, fontWeight: '700', marginLeft: 8, color: hex(nara.color) }}
        />
      </FlexWidget>
      <FlexWidget style={{ width: 'match_parent', height: 56, flexDirection: 'row', marginTop: 8 }}>
        {rest.map((shortcut, index) => (
          <Tile
            key={shortcut.label}
            shortcut={shortcut}
            radius={16}
            fontSize={10}
            marginLeft={index === 0 ? 0 : 8}
          />
        ))}
      </FlexWidget>
    </Card>
  );
}

function Chip({ prompt, marginLeft }: { prompt: string; marginLeft: number }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: naraPromptLink(prompt) }}
      style={{
        marginLeft,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: hex(colors.borderLight),
        paddingHorizontal: 12,
        paddingVertical: 5,
      }}
    >
      <TextWidget
        text={prompt}
        maxLines={1}
        style={{ fontSize: 12, fontWeight: '500', color: hex(colors.textPrimary) }}
      />
    </FlexWidget>
  );
}

/** 4x4: greeting, masked balance, composer, the user's own suggestions and the shortcuts. */
function LargeReady({ snapshot }: { snapshot: WidgetSnapshot }) {
  const greeting = snapshot.firstName ? `Hai, ${snapshot.firstName}!` : 'Hai!';
  const balanceLabel = snapshot.accountLabel ? `Saldo ${snapshot.accountLabel}` : 'Saldo';
  return (
    <Card padding={20}>
      <Header title={greeting} subtitle="NARA siap bantu urusan keuanganmu" />

      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: APP_LINK_PREFIX }}
        accessibilityLabel="Buka wondr untuk melihat saldo"
        style={{
          width: 'match_parent',
          marginTop: 12,
          padding: 12,
          borderRadius: 14,
          backgroundColor: hex(colors.bgSecondary),
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
          <TextWidget
            text={balanceLabel}
            maxLines={1}
            style={{ fontSize: 12, color: hex(colors.textSecondary) }}
          />
          <TextWidget
            text="Rp********"
            style={{
              fontSize: 18,
              fontWeight: '700',
              marginTop: 2,
              color: hex(colors.textPrimary),
            }}
          />
        </FlexWidget>
        <FlexWidget
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: hex(colors.bgPrimary),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="eyeOff" color={colors.textPrimary} />
        </FlexWidget>
      </FlexWidget>

      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: WIDGET_LINKS.chat }}
        style={{
          width: 'match_parent',
          height: 48,
          marginTop: 12,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: hex(colors.borderLight),
          paddingLeft: 12,
          paddingRight: 6,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <ImageWidget image={MASCOT} imageWidth={24} imageHeight={24} />
        <FlexWidget style={{ flex: 1, marginLeft: 8 }}>
          <TextWidget
            text="Ketik atau ucapkan perintah…"
            maxLines={1}
            style={{ fontSize: 14, color: hex(colors.textSecondary) }}
          />
        </FlexWidget>
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: WIDGET_LINKS.voice }}
          accessibilityLabel="Perintah suara"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: hex(colors.naraTileTeal),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="mic" color={colors.textPrimary} />
        </FlexWidget>
      </FlexWidget>

      {snapshot.prompts.length > 0 ? (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', marginTop: 12 }}>
          {snapshot.prompts.map((prompt, index) => (
            <Chip key={prompt} prompt={prompt} marginLeft={index === 0 ? 0 : 8} />
          ))}
        </FlexWidget>
      ) : null}

      <TileRow />
    </Card>
  );
}

function SkeletonBar({ width, height }: { width: number; height: number }) {
  return (
    <FlexWidget
      style={{ width, height, borderRadius: 8, backgroundColor: hex(colors.surfaceMuted) }}
    />
  );
}

/** Grey placeholders while the widget reads what the app last saved. */
function Loading({ size }: { size: WidgetSize }) {
  return (
    <Card padding={size === 'small' ? 14 : 16}>
      {size === 'small' ? null : (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
          <FlexWidget
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: hex(colors.surfaceMuted),
            }}
          />
          <FlexWidget style={{ marginLeft: 12, flexDirection: 'column' }}>
            <SkeletonBar width={140} height={14} />
            <FlexWidget style={{ marginTop: 8 }}>
              <SkeletonBar width={200} height={12} />
            </FlexWidget>
          </FlexWidget>
        </FlexWidget>
      )}
      <FlexWidget
        style={{
          flex: 1,
          width: 'match_parent',
          flexDirection: 'row',
          marginTop: size === 'small' ? 0 : 12,
        }}
      >
        {[0, 1, 2].slice(0, size === 'small' ? 2 : 3).map((index) => (
          <FlexWidget
            key={index}
            style={{
              flex: 1,
              height: 'match_parent',
              marginLeft: index === 0 ? 0 : 8,
              borderRadius: 20,
              backgroundColor: hex(colors.surfaceMuted),
            }}
          />
        ))}
      </FlexWidget>
    </Card>
  );
}

/** Message plus one full-width button; the layout of the locked and error states. */
function Notice({
  size,
  badge,
  title,
  titleIcon,
  body,
  button,
}: {
  size: WidgetSize;
  badge: React.ReactNode;
  title: string;
  titleIcon?: keyof typeof ICONS;
  body: string;
  button: React.ReactNode;
}) {
  const small = size === 'small';
  return (
    <Card padding={small ? 14 : 16}>
      <FlexWidget
        style={{
          flex: 1,
          width: 'match_parent',
          flexDirection: small ? 'column' : 'row',
          alignItems: small ? 'flex-start' : 'center',
        }}
      >
        {badge}
        <FlexWidget
          style={{
            flex: small ? 0 : 1,
            flexDirection: 'column',
            marginLeft: small ? 0 : 12,
            marginTop: small ? 8 : 0,
          }}
        >
          <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
            {titleIcon ? (
              <FlexWidget style={{ marginRight: 6 }}>
                <Icon name={titleIcon} color={colors.textPrimary} size={16} />
              </FlexWidget>
            ) : null}
            <Title text={title} />
          </FlexWidget>
          {small ? null : <Subtitle text={body} maxLines={size === 'large' ? 3 : 2} />}
        </FlexWidget>
      </FlexWidget>
      {button}
    </Card>
  );
}

function NoticeButton({
  label,
  icon,
  filled,
  clickAction,
  uri,
}: {
  label: string;
  icon?: keyof typeof ICONS;
  filled: boolean;
  clickAction: string;
  uri?: string;
}) {
  return (
    <FlexWidget
      clickAction={clickAction}
      clickActionData={uri ? { uri } : undefined}
      accessibilityLabel={label}
      style={{
        width: 'match_parent',
        height: 44,
        marginTop: 8,
        borderRadius: 999,
        backgroundColor: hex(filled ? colors.naraTileTeal : colors.bgPrimary),
        borderWidth: filled ? 0 : 1,
        borderColor: hex(colors.borderLight),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon ? (
        <FlexWidget style={{ marginRight: 8 }}>
          <Icon name={icon} color={colors.textPrimary} size={18} />
        </FlexWidget>
      ) : null}
      <TextWidget
        text={label}
        style={{ fontSize: 14, fontWeight: '600', color: hex(colors.textPrimary) }}
      />
    </FlexWidget>
  );
}

/** Nobody is logged in on this device: every shortcut is hidden behind one button to the app. */
function Locked({ size }: { size: WidgetSize }) {
  return (
    <Notice
      size={size}
      badge={<MascotBadge size={size === 'small' ? 44 : 64} />}
      title="Masuk dulu, ya"
      titleIcon="lock"
      body="Demi keamanan, NARA, Transfer dan QRIS aktif setelah kamu login."
      button={
        <NoticeButton label="Buka wondr" filled clickAction="OPEN_URI" uri={APP_LINK_PREFIX} />
      }
    />
  );
}

function ErrorState({ size }: { size: WidgetSize }) {
  return (
    <Notice
      size={size}
      badge={
        <FlexWidget
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: hex(colors.dangerSurface),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="alert" color={colors.expenseCoral} />
        </FlexWidget>
      }
      title="Widget gagal dimuat"
      body="Cek koneksi internetmu, lalu coba lagi."
      button={
        <NoticeButton label="Coba lagi" icon="retry" filled={false} clickAction={RETRY_ACTION} />
      }
    />
  );
}

/** The widget for `widgetName` (from app.json) in `state`; null for an unknown widget. */
export function renderNaraWidget(widgetName: string, state: WidgetState) {
  const size = WIDGET_SIZES[widgetName];
  if (!size) return null;
  switch (state.kind) {
    case 'loading':
      return <Loading size={size} />;
    case 'locked':
      return <Locked size={size} />;
    case 'error':
      return <ErrorState size={size} />;
    case 'ready':
      if (size === 'small') return <SmallReady />;
      if (size === 'medium') return <MediumReady />;
      return <LargeReady snapshot={state.snapshot} />;
  }
}
