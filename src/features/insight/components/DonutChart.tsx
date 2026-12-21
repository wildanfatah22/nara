import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import type { FinancialRecapCategory } from '@/services/api/types';
import { colors } from '@/theme';
import { renderCategoryIcon } from './categoryIcons';

interface DonutChartProps {
  categories: FinancialRecapCategory[];
  size?: number;
  strokeWidth?: number;
}

/** "Rincian kategori" donut, arcs sized by each category's share (ref: insightrekap.mp4). */
export function DonutChart({
  categories,
  size = 188,
  strokeWidth = 34,
}: DonutChartProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const totalAmount = categories.reduce((sum, c) => sum + c.amount, 0);
  const dominant = categories[0];

  let cumulativeFraction = 0;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${center}, ${center}`}>
          {totalAmount <= 0 ? (
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={colors.surfaceMuted}
              strokeWidth={strokeWidth}
              fill="none"
            />
          ) : (
            categories.map((cat) => {
              const fraction = cat.amount / totalAmount;
              const segLen = Math.max(2, fraction * circumference);
              const gap = categories.length > 1 ? 2 : 0;
              const visibleLen = Math.max(1, segLen - gap);
              const dashOffset = -cumulativeFraction * circumference;
              cumulativeFraction += fraction;

              return (
                <Circle
                  key={cat.code}
                  cx={center}
                  cy={center}
                  r={radius}
                  stroke={cat.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${visibleLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  fill="none"
                />
              );
            })
          )}
        </G>
      </Svg>

      {/* Center badge: icon of the top category. */}
      {dominant ? (
        <View style={styles.centerBadge}>
          {renderCategoryIcon(dominant.iconKey, 24, dominant.color)}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  centerBadge: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
