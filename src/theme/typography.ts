import type { TextStyle } from 'react-native';

export const typography = {
  displayAmount: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',
  },
  h1: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
  },
  h2: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  h3: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  bodyBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  captionMedium: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  micro: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '500',
  },
} satisfies Record<string, TextStyle>;
