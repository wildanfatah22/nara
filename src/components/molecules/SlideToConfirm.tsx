import React from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ChevronsRight } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';

const THUMB_SIZE = 52;
const TRACK_PADDING = 4;
/** How far (share of the track) the thumb must travel to count as a deliberate confirm. */
const CONFIRM_AT = 0.9;
/** Back to start after confirming, so the slider is ready if the user returns from the PIN. */
const RESET_DELAY_MS = 600;

interface SlideToConfirmProps {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
}

/**
 * Drag the thumb to the end to confirm: a deliberate gesture before the PIN, so a stray tap
 * never starts a debit. Screen readers get the same action through `accessibilityActions`.
 */
export function SlideToConfirm({ label, onConfirm, disabled = false }: SlideToConfirmProps) {
  const maxX = useSharedValue(0);
  const translateX = useSharedValue(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    maxX.set(Math.max(0, event.nativeEvent.layout.width - THUMB_SIZE - TRACK_PADDING * 2));
  };

  const pan = usePanGesture({
    enabled: !disabled,
    activeOffsetX: [-8, 8],
    onUpdate: (event) => {
      'worklet';
      translateX.set(Math.min(Math.max(event.translationX, 0), maxX.get()));
    },
    onDeactivate: () => {
      'worklet';
      const limit = maxX.get();
      if (limit > 0 && translateX.get() >= limit * CONFIRM_AT) {
        translateX.set(
          withSpring(limit, undefined, () => {
            translateX.set(withDelay(RESET_DELAY_MS, withTiming(0)));
          })
        );
        scheduleOnRN(onConfirm);
      } else {
        translateX.set(withSpring(0));
      }
    },
  });

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));
  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.get(), [0, Math.max(maxX.get(), 1) * 0.6], [1, 0], 'clamp'),
  }));

  return (
    <View
      onLayout={handleLayout}
      style={[styles.track, disabled && styles.disabled]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityHint="Geser ke kanan untuk melanjutkan"
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate' && !disabled) onConfirm();
      }}
    >
      <Animated.Text
        style={[styles.label, disabled && styles.labelDisabled, labelStyle]}
        numberOfLines={1}
      >
        {label}
      </Animated.Text>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.thumb, disabled && styles.thumbDisabled, thumbStyle]}>
          <ChevronsRight size={26} color={colors.textPrimary} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: THUMB_SIZE + TRACK_PADDING * 2,
    borderRadius: radius.pill,
    backgroundColor: colors.brandOrange,
    padding: TRACK_PADDING,
    justifyContent: 'center',
  },
  // Disabled reads as "not yet" (e.g. balance too low): grey track, white knob.
  disabled: {
    backgroundColor: colors.tileGray,
  },
  labelDisabled: {
    color: colors.textSecondary,
  },
  thumbDisabled: {
    backgroundColor: colors.bgPrimary,
  },
  label: {
    ...typography.bodyBold,
    color: colors.bgPrimary,
    position: 'absolute',
    left: THUMB_SIZE + spacing.lg,
    right: spacing.lg,
    textAlign: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: colors.brandLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
