export const colors = {
  // Brand & Primary Accents
  brandOrange: '#FF6B18',
  brandOrangeDark: '#E85A0C',
  brandTeal: '#3CDDD5',
  brandTealPressed: '#2CC7BF',
  brandLime: '#DBF02F',
  brandPurple: '#8F7CE8',

  // wondr by BNI app palette (sampled from reference screenshots in docs/)
  brandOrangeBright: '#FE7A00',
  brandOrangeSoft: '#FFA15C',
  brandPeach: '#FFDAC0',
  brandYellow: '#FEC200',
  brandPink: '#FFA5FF',
  brandPeriwinkle: '#92B6FF',
  brandLavender: '#BFA5EC',
  logoTealBar: '#00DDD4',
  tealMint: '#7FE8E1',
  tealMintLight: '#B5F2ED',
  promoLime: '#E9F879',
  promoLavender: '#DCCDF4',
  promoArtTeal: '#0A9AA8',
  gopayBlue: '#00B1DA',
  linkajaRed: '#E82529',
  linkOrange: '#F0792B',
  headerGray: '#F7F7F7',
  dotInactive: '#C6C6C6',

  // Semantic & Feedback
  incomeGreen: '#22B573',
  expenseCoral: '#EE5A52',
  warningAmber: '#F5B731',
  infoMint: '#E6F8F5',
  /** Readable teal for text/links on white (brandTeal is too light for text). */
  tealInk: '#1E7A6D',
  tealInkDeep: '#0D7D72',
  /** Soft red surface behind warnings and destructive notes. */
  dangerSurface: '#FFF1F0',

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
  /** NARA tile and mic on the home-screen widget. */
  naraTileTeal: '#71D4C5',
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
