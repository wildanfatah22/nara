export const colors = {
  // Brand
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

  // Semantic / feedback
  incomeGreen: '#22B573',
  expenseCoral: '#EE5A52',
  warningAmber: '#F5B731',
  infoMint: '#E6F8F5',
  /** Readable teal for text/links on white (brandTeal is too light for text). */
  tealInk: '#1E7A6D',
  tealInkDeep: '#0D7D72',
  /** Soft red surface behind warnings and destructive notes. */
  dangerSurface: '#FFF1F0',

  // Neutrals and surfaces
  bgPrimary: '#FFFFFF',
  bgSecondary: '#F7F8FA',
  surfaceMuted: '#EFEFF1',
  surfaceDark: '#1C1D21',
  scannerBg: '#161D22',
  shadow: '#000000',
  textPrimary: '#1A1A1A',
  textSecondary: '#6E7179',
  textMuted: '#9CA0A8',
  borderLight: '#E6E8EC',
  overlayBackdrop: 'rgba(0, 0, 0, 0.55)',

  // Feature-specific surfaces & accents
  categoryBlue: '#4B8BFF',
  categorySlate: '#64748B',
  tileGold: '#FDE69A',
  rekapHeaderTeal: '#5CC9BE',
  portfolioMint: '#C2EFE7',
  portfolioMintLight: '#D6F7F1',
  portfolioMintDeep: '#B1E9DF',
  portfolioSavingsHeader: '#FA9E5C',
  portfolioDplkHeader: '#DFD4FF',
  portfolioCreditHeader: '#C4CFFF',
  portfolioCreditBlue: '#4B6EEB',
  flagRed: '#DC2626',

  // Quick-feature grid tile pastels (4x2)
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

/** RPG badge tier palettes from 02_ARCHITECTURE_AND_MVP_SPECS.md §2.2. */
export const badgeTierColors = {
  BRONZE: { bg: '#FCE7D6', border: '#D97736', icon: '#9A4B16' },
  SILVER: { bg: '#E8F4F8', border: '#64748B', icon: '#334155' },
  GOLD: { bg: '#FEF3C7', border: '#D97706', icon: '#B45309' },
} as const;

/** NARA's own palette from the mascot character sheet. Never recolor NARA with app tokens. */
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
