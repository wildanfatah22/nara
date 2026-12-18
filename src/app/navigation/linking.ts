import { Linking } from 'react-native';
import type { LinkingOptions } from '@react-navigation/native';
import { useAuthStore } from '@/store/authStore';
import { APP_LINK_PREFIX, DEEP_LINK_SCREENS } from './deepLinks';
import type { RootStackParamList } from './types';

let pendingUrl: string | null = null;
let deliver: ((url: string) => void) | null = null;
let onHeld: (() => void) | null = null;

/** Logged out, the target screens are not in the stack yet: keep the link until login. */
function holdUntilLogin(url: string | null | undefined): string | null {
  if (!url?.startsWith(APP_LINK_PREFIX) || useAuthStore.getState().isAuthenticated) {
    return url ?? null;
  }
  pendingUrl = url;
  onHeld?.();
  return null;
}

export function hasPendingDeepLink(): boolean {
  return pendingUrl !== null;
}

/** Calls `listener` whenever a link is held for login, e.g. a widget tap while logged out. */
export function onPendingDeepLink(listener: () => void): () => void {
  onHeld = listener;
  return () => {
    if (onHeld === listener) onHeld = null;
  };
}

/** Call once the user is logged in: opens the widget link they tapped before logging in. */
export function openPendingDeepLink(): void {
  const url = pendingUrl;
  pendingUrl = null;
  if (url) deliver?.(url);
}

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [APP_LINK_PREFIX],
  // Dashboard sits under the opened screen, so Back returns to it instead of leaving the app.
  config: { initialRouteName: 'Dashboard', screens: DEEP_LINK_SCREENS },
  getInitialURL: async () => holdUntilLogin(await Linking.getInitialURL()),
  subscribe: (listener) => {
    deliver = listener;
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const next = holdUntilLogin(url);
      if (next) listener(next);
    });
    return () => {
      deliver = null;
      subscription.remove();
    };
  },
};
