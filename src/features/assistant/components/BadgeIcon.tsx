import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Award,
  Coffee,
  Lock,
  ShoppingBag,
  Sparkles,
  Ticket,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react-native';
import type { BadgeTier } from '@/services/api/types';
import { colors } from '@/theme';

interface BadgeIconProps {
  iconKey: string;
  tier: BadgeTier;
  unlocked: boolean;
  size?: 'xs' | 'md' | 'lg';
}

const TIER_VISUAL: Record<BadgeTier, { bg: string; border: string; icon: string }> = {
  BRONZE: {
    bg: '#FCE7D6',
    border: '#D97736',
    icon: '#9A4B16',
  },
  SILVER: {
    bg: '#E8F4F8',
    border: '#64748B',
    icon: '#334155',
  },
  GOLD: {
    bg: '#FEF3C7',
    border: '#D97706',
    icon: '#B45309',
  },
};

const DIMENSIONS = {
  xs: { box: 22, iconSize: 12, borderWidth: 1.2 },
  md: { box: 42, iconSize: 20, borderWidth: 1.8 },
  lg: { box: 54, iconSize: 24, borderWidth: 2 },
} as const;

/** Badge tier in Indonesian, for labels next to a badge. */
export const BADGE_TIER_LABEL: Record<BadgeTier, string> = {
  BRONZE: 'Perunggu',
  SILVER: 'Perak',
  GOLD: 'Emas',
};

export function BadgeIcon({ iconKey, tier, unlocked, size = 'md' }: BadgeIconProps) {
  const dim = DIMENSIONS[size] ?? DIMENSIONS.md;
  const tierPalette = TIER_VISUAL[tier] ?? TIER_VISUAL.BRONZE;
  const palette = unlocked
    ? tierPalette
    : {
        bg: colors.surfaceMuted,
        border: colors.borderLight,
        icon: colors.textMuted,
      };

  const renderGlyph = () => {
    if (!unlocked) {
      return <Lock size={dim.iconSize} color={palette.icon} />;
    }
    switch (iconKey) {
      case 'sparkles':
        return <Sparkles size={dim.iconSize} color={palette.icon} />;
      case 'trending':
        return <TrendingUp size={dim.iconSize} color={palette.icon} />;
      case 'zap':
        return <Zap size={dim.iconSize} color={palette.icon} />;
      case 'utensils':
        return <Coffee size={dim.iconSize} color={palette.icon} />;
      case 'shopping':
        return <ShoppingBag size={dim.iconSize} color={palette.icon} />;
      case 'users':
        return <Users size={dim.iconSize} color={palette.icon} />;
      case 'ticket':
        return <Ticket size={dim.iconSize} color={palette.icon} />;
      default:
        return <Award size={dim.iconSize} color={palette.icon} />;
    }
  };

  return (
    <View
      style={[
        styles.circle,
        {
          width: dim.box,
          height: dim.box,
          borderRadius: dim.box / 2,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: dim.borderWidth,
        },
      ]}
    >
      {renderGlyph()}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
