/** `wondr://` links, opened by the home-screen widget. Kept free of React Native for tests. */
export const APP_LINK_PREFIX = 'wondr://';

export const WIDGET_LINKS = {
  chat: `${APP_LINK_PREFIX}nara`,
  voice: `${APP_LINK_PREFIX}nara?autoStartVoice=1`,
  transfer: `${APP_LINK_PREFIX}transfer`,
  qris: `${APP_LINK_PREFIX}qris`,
} as const;

/** Opens NARA chat and sends `prompt`; a transfer still ends at Konfirmasi + PIN. */
export function naraPromptLink(prompt: string): string {
  return `${WIDGET_LINKS.chat}?initialPrompt=${encodeURIComponent(prompt)}`;
}

/** Path per screen. Only entry screens: every debit still goes through Konfirmasi + PIN. */
export const DEEP_LINK_SCREENS = {
  SahabatWondr: {
    path: 'nara',
    parse: { autoStartVoice: (value: string) => value === '1' },
  },
  TransferHub: 'transfer',
  QrisScanner: 'qris',
};
