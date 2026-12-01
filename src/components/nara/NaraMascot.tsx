import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { naraColors } from '@/theme';
import { NaraFullBodySvg } from './NaraFullBodySvg';
import { NaraHeadSvg } from './NaraHeadSvg';
import {
  resolveNaraPresentation,
  type NaraBackdrop,
  type NaraMascotProps,
} from './naraTypes';

const BACKDROP_BG: Record<Exclude<NaraBackdrop, 'none'>, string> = {
  ivory: naraColors.ivory,
  white: '#FFFFFF',
  mist: naraColors.turquoiseMist,
};

/**
 * Unified NARA mascot component enforcing Character Style Guide rules
 * (minimum size, mood-pose defaults, clear space, and background contrast).
 */
export const NaraMascot = React.memo(function NaraMascot({
  variant = 'auto',
  mood,
  pose = 'standing',
  prop = 'none',
  size,
  animated = false,
  backdrop = 'none',
  accessibilityLabel = 'Maskot NARA Sahabat Wondr',
}: NaraMascotProps) {
  const defaultSize = variant === 'head' ? 36 : 96;
  const targetSize = size ?? defaultSize;

  const resolved = resolveNaraPresentation({
    variant,
    mood,
    pose,
    size: targetSize,
  });

  const reducedMotion = useReducedMotion();
  const floatY = useSharedValue(0);
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    if (!animated || reducedMotion) {
      floatY.value = 0;
      pulseScale.value = 1;
      return;
    }

    if (resolved.variant === 'full') {
      floatY.value = withRepeat(
        withSequence(
          withTiming(-2.5, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
          withTiming(2.5, { duration: 1200, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
      pulseScale.value = 1;
    } else {
      floatY.value = 0;
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.04, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
    }
  }, [animated, floatY, pulseScale, reducedMotion, resolved.variant]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: pulseScale.value }],
  }));

  const innerSize = Math.max(16, targetSize - resolved.clearSpace * 2);

  const shouldAnimate = animated && !reducedMotion;

  const artwork =
    resolved.variant === 'head' ? (
      <NaraHeadSvg
        size={innerSize}
        mood={resolved.mood}
        showAccents={targetSize >= 40}
        animated={shouldAnimate}
      />
    ) : (
      <NaraFullBodySvg
        size={innerSize}
        mood={resolved.mood}
        pose={resolved.pose}
        prop={prop}
        animated={shouldAnimate}
      />
    );

  const backdropStyle =
    backdrop !== 'none'
      ? {
          width: targetSize,
          height: targetSize,
          borderRadius: targetSize / 2,
          backgroundColor: BACKDROP_BG[backdrop],
          borderWidth: backdrop === 'ivory' ? 1 : 0,
          borderColor: naraColors.ivorySand,
        }
      : {
          width: targetSize,
          height: targetSize,
        };

  return (
    <View
      style={[styles.container, backdropStyle]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={animatedStyle}>{artwork}</Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
