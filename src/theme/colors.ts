export const colors = {
  // Brand & Primary Accents
  brandOrange: '#FF6B18',
  brandOrangeDark: '#E85A0C',
  brandTeal: '#71D4C5',
  brandTealPressed: '#58BFB0',
  brandLime: '#D9ED51',
  brandPurple: '#8F7CE8',

  // Semantic & Feedback
  incomeGreen: '#22B573',
  expenseCoral: '#EE5A52',
  warningAmber: '#F5B731',
  infoMint: '#E6F8F5',

  // Neutrals & Surfaces
  bgPrimary: '#FFFFFF',
  bgSecondary: '#F7F8FA',
  surfaceMuted: '#EFEFF1',
  surfaceDark: '#1C1D21',
  textPrimary: '#1A1A1A',
  textSecondary: '#6E7179',
  textMuted: '#9CA0A8',
  borderLight: '#E6E8EC',
  overlayBackdrop: 'rgba(0, 0, 0, 0.55)',

  // Feature Tile Pastels (4x2 Quick Grid)
  tileBlue: '#CFE8FF',
  tileOrange: '#FFE1C6',
  tilePink: '#FFD9DF',
  tileMint: '#C9F2E8',
  tileLime: '#E7F3B5',
  tileLavender: '#E4DCFF',
  tileGray: '#F1F2F4',
} as const;

/**
 * Dedicated palette from NARA Mascot Character Sheet (never recolor NARA to app tokens).
 */
export const naraColors = {
  turquoise: '#1FB5AD',
  turquoiseDeep: '#157B76',
  turquoiseHighlight: '#4CD3CB',
  turquoiseMist: '#9BE3DB',
  ivory: '#FBF3E4',
  ivorySand: '#EBDDC4',
  navy: '#12295B',
  orange: '#F57C2B',
  orangeDeep: '#D95F14',
  orangeTextOnIvory: '#B34509',
  cheekPeach: '#F7B082',
  shadow: 'rgba(18, 41, 91, 0.10)',
} as const;

export type ColorToken = keyof typeof colors;
export type NaraColorToken = keyof typeof naraColors;
