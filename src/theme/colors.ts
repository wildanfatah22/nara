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

export type ColorToken = keyof typeof colors;
