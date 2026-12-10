import React, { memo } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStoryBeat } from '../../hooks/useStoryBeat';
import type { StoryBeat } from '../../utils/wrappedPresentation';
import { WrappedAuraBackground } from './WrappedAuraBackground';
import {
  WRAPPED_SCREEN_WIDTH,
  WRAPPED_SLIDE_THEMES,
  WRAPPED_SLIDE_KEYS,
  wrappedLayout,
  type WrappedSlideKey,
  type WrappedSlideTheme,
} from './wrappedTheme';

interface WrappedSlideFrameProps {
  slideKey: WrappedSlideKey;
  scrollX: Animated.Value;
  isActive: boolean;
  isPaused: boolean;
  onHoldChange: (holding: boolean) => void;
  onPrev: () => void;
  onNext: () => void;
  children: (beat: StoryBeat, theme: WrappedSlideTheme) => React.ReactNode;
}

/**
 * Shared page chrome for every story: dark canvas, animated aura, edge taps, hold-to-pause,
 * scroll-driven parallax and the question → answer → details beat clock.
 */
export const WrappedSlideFrame = memo(function WrappedSlideFrame({
  slideKey,
  scrollX,
  isActive,
  isPaused,
  onHoldChange,
  onPrev,
  onNext,
  children,
}: WrappedSlideFrameProps) {
  const theme = WRAPPED_SLIDE_THEMES[slideKey];
  const index = WRAPPED_SLIDE_KEYS.indexOf(slideKey);
  const beat = useStoryBeat(isActive, isPaused);
  const insets = useSafeAreaInsets();

  const inputRange = [
    (index - 1) * WRAPPED_SCREEN_WIDTH,
    index * WRAPPED_SCREEN_WIDTH,
    (index + 1) * WRAPPED_SCREEN_WIDTH,
  ];
  const scale = scrollX.interpolate({
    inputRange,
    outputRange: [0.92, 1, 0.92],
    extrapolate: 'clamp',
  });
  const opacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.5, 1, 0.5],
    extrapolate: 'clamp',
  });

  return (
    <View
      style={wrappedLayout.slidePage}
      onTouchStart={() => onHoldChange(true)}
      onTouchEnd={() => onHoldChange(false)}
      onTouchCancel={() => onHoldChange(false)}
    >
      <WrappedAuraBackground
        aura={theme.aura}
        variant={theme.auraVariant}
        placement={theme.auraPlacement}
        isActive={isActive}
      />

      <Pressable
        onPress={onPrev}
        style={wrappedLayout.leftTapEdge}
        accessibilityLabel="Slide sebelumnya"
      />
      <Pressable
        onPress={onNext}
        style={wrappedLayout.rightTapEdge}
        accessibilityLabel="Slide berikutnya"
      />

      <Animated.View
        style={[
          wrappedLayout.body,
          { paddingTop: insets.top + 72, paddingBottom: Math.max(insets.bottom, 12) + 56 },
          { opacity, transform: [{ scale }] },
        ]}
      >
        {children(beat, theme)}
      </Animated.View>
    </View>
  );
});
