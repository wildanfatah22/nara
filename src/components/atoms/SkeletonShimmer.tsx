import React, { useEffect } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, radius } from '@/theme';

interface SkeletonShimmerProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonShimmer({
  width = '100%',
  height,
  borderRadius = radius.md,
  style,
}: SkeletonShimmerProps) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(0.95, { duration: 650 }),
          withTiming(0.45, { duration: 650 })
        ),
        -1,
        false
      )
    );
    return () => cancelAnimation(opacity);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        { width, height, borderRadius },
        animatedStyle,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surfaceMuted,
  },
});
