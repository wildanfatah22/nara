import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';

interface WondrLogoProps {
  variant?: 'dark' | 'white';
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: { fontSize: 22, barWidth: 26, barHeight: 4, subSize: 9 },
  md: { fontSize: 28, barWidth: 32, barHeight: 5, subSize: 11 },
  lg: { fontSize: 38, barWidth: 42, barHeight: 6, subSize: 13 },
} as const;

/**
 * Brand wordmark matching "wondr by BNI" with the signature teal underline bar.
 */
export function WondrLogo({ variant = 'dark', size = 'sm' }: WondrLogoProps) {
  const dim = SIZE_MAP[size];
  const textColor = variant === 'white' ? colors.bgPrimary : colors.textPrimary;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={[styles.wordmark, { fontSize: dim.fontSize, color: textColor }]}>
          wondr
        </Text>
      </View>
      <View style={styles.subRow}>
        <View
          style={[
            styles.tealBar,
            {
              width: dim.barWidth,
              height: dim.barHeight,
              backgroundColor: colors.brandTeal,
            },
          ]}
        />
        <Text style={[styles.byBni, { fontSize: dim.subSize, color: textColor }]}>by BNI</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -2,
    gap: 6,
  },
  tealBar: {
    borderRadius: 3,
  },
  byBni: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
