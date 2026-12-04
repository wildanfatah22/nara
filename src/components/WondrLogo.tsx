import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';

interface WondrLogoProps {
  variant?: 'dark' | 'white';
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: { fontSize: 30, barWidth: 20, barHeight: 4, subSize: 8, barOffset: 9 },
  md: { fontSize: 36, barWidth: 24, barHeight: 5, subSize: 10, barOffset: 11 },
  lg: { fontSize: 58, barWidth: 38, barHeight: 8, subSize: 15, barOffset: 18 },
} as const;

/**
 * Brand wordmark "wondr by BNI": orange wordmark, teal bar under the "o",
 * and "by BNI" right-aligned beneath "dr" (matches docs/initialscreen.jpeg).
 */
export function WondrLogo({ variant = 'dark', size = 'sm' }: WondrLogoProps) {
  const dim = SIZE_MAP[size];
  const isWhite = variant === 'white';
  const wordmarkColor = isWhite ? colors.bgPrimary : colors.brandOrangeBright;
  const subColor = isWhite ? colors.bgPrimary : colors.textSecondary;

  return (
    <View style={styles.container} accessibilityRole="image" accessibilityLabel="wondr by BNI">
      <Text
        style={[
          styles.wordmark,
          { fontSize: dim.fontSize, lineHeight: dim.fontSize * 1.05, color: wordmarkColor },
        ]}
      >
        wondr
      </Text>
      <View style={styles.subRow}>
        <View
          style={[
            styles.tealBar,
            {
              width: dim.barWidth,
              height: dim.barHeight,
              marginLeft: dim.barOffset,
              backgroundColor: isWhite ? colors.bgPrimary : colors.logoTealBar,
            },
          ]}
        />
        <Text style={[styles.byBni, { fontSize: dim.subSize, color: subColor }]}>
          by <Text style={styles.bni}>BNI</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'stretch',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -1,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: -2,
  },
  tealBar: {
    borderRadius: 1,
  },
  byBni: {
    fontWeight: '500',
    marginRight: 2,
  },
  bni: {
    fontWeight: '800',
  },
});
