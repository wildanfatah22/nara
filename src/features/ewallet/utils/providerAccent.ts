import { colors } from '@/theme';

/** Presentation-only accent per provider; unknown providers fall back to brand teal. */
export function providerAccent(providerCode: string): string {
  switch (providerCode.toUpperCase()) {
    case 'GOPAY':
      return colors.gopayBlue;
    case 'LINKAJA':
      return colors.linkajaRed;
    default:
      return colors.brandTeal;
  }
}
