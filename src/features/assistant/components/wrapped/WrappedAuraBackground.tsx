import React, { memo, useEffect, useId } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { type AuraPlacement, type AuraVariant } from './wrappedTheme';

const ZONE_HEIGHT = 300;

interface AuraZoneProps {
  zone: 'top' | 'bottom';
  colorA: string;
  colorB: string;
  variant: AuraVariant;
  isActive: boolean;
}

/** One glowing shape cluster hugging the top or bottom edge, gently drifting while active. */
const AuraZone = memo(function AuraZone({ zone, colorA, colorB, variant, isActive }: AuraZoneProps) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradLinear = `lin${rawId}`;
  const gradA = `radA${rawId}`;
  const gradB = `radB${rawId}`;
  const isTop = zone === 'top';
  const { width: W } = useWindowDimensions();
  const drift = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      drift.set(
        withRepeat(
          withTiming(1, { duration: 4800, easing: Easing.inOut(Easing.sin) }),
          -1,
          true
        )
      );
    } else {
      cancelAnimation(drift);
      drift.set(0);
    }
    return () => cancelAnimation(drift);
  }, [drift, isActive]);

  const animatedStyle = useAnimatedStyle(() => {
    const value = drift.get();
    return {
      transform: [
        { translateY: (isTop ? -1 : 1) * 16 * value },
        { scale: 1 + 0.06 * value },
      ],
      opacity: 0.82 + 0.18 * value,
    };
  });

  const edgeY = isTop ? 0 : ZONE_HEIGHT;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.zone, isTop ? styles.zoneTop : styles.zoneBottom, animatedStyle]}
    >
      <Svg width={W} height={ZONE_HEIGHT} viewBox={`0 0 ${W} ${ZONE_HEIGHT}`}>
        <Defs>
          <LinearGradient id={gradLinear} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={colorA} stopOpacity="1" />
            <Stop offset="1" stopColor={colorB} stopOpacity="1" />
          </LinearGradient>
          <RadialGradient id={gradA} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colorA} stopOpacity="0.95" />
            <Stop offset="1" stopColor={colorA} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={gradB} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colorB} stopOpacity="0.9" />
            <Stop offset="1" stopColor={colorB} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {variant === 'arcs'
          ? [0, 1, 2, 3].map((i) => {
              const rx = 70 + i * 62;
              const ry = 26 + i * 24;
              const cy = isTop ? edgeY + 10 + i * 8 : edgeY - 10 - i * 8;
              const stroke = 24 - i * 4;
              return (
                <React.Fragment key={i}>
                  <Ellipse
                    cx={W / 2}
                    cy={cy}
                    rx={rx}
                    ry={ry}
                    fill="none"
                    stroke={`url(#${gradLinear})`}
                    strokeWidth={stroke * 2.4}
                    opacity={0.22}
                  />
                  <Ellipse
                    cx={W / 2}
                    cy={cy}
                    rx={rx}
                    ry={ry}
                    fill="none"
                    stroke={`url(#${gradLinear})`}
                    strokeWidth={stroke}
                  />
                </React.Fragment>
              );
            })
          : null}

        {variant === 'swirl' ? (
          <>
            <Circle cx={W * 0.22} cy={isTop ? 70 : ZONE_HEIGHT - 70} r={W * 0.55} fill={`url(#${gradA})`} />
            <Circle cx={W * 0.82} cy={isTop ? 110 : ZONE_HEIGHT - 110} r={W * 0.5} fill={`url(#${gradB})`} />
            <Circle cx={W * 0.5} cy={edgeY} r={W * 0.46} fill={`url(#${gradA})`} />
          </>
        ) : null}

        {variant === 'glow' ? (
          <>
            <Circle cx={W * 0.2} cy={edgeY} r={W * 0.6} fill={`url(#${gradA})`} />
            <Circle cx={W * 0.85} cy={isTop ? 40 : ZONE_HEIGHT - 40} r={W * 0.42} fill={`url(#${gradB})`} />
          </>
        ) : null}
      </Svg>
    </Animated.View>
  );
});

interface WrappedAuraBackgroundProps {
  aura: readonly [string, string];
  variant: AuraVariant;
  placement: AuraPlacement;
  isActive: boolean;
}

export const WrappedAuraBackground = memo(function WrappedAuraBackground({
  aura,
  variant,
  placement,
  isActive,
}: WrappedAuraBackgroundProps) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {placement !== 'bottom' ? (
        <AuraZone zone="top" colorA={aura[0]} colorB={aura[1]} variant={variant} isActive={isActive} />
      ) : null}
      {placement !== 'top' ? (
        <AuraZone zone="bottom" colorA={aura[1]} colorB={aura[0]} variant={variant} isActive={isActive} />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  zone: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ZONE_HEIGHT,
  },
  zoneTop: {
    top: 0,
  },
  zoneBottom: {
    bottom: 0,
  },
});
