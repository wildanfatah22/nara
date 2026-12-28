import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { NaraHeadSvg } from './NaraHeadSvg';
import {
  resolveNaraPoseImage,
  resolveNaraPresentation,
  type NaraBackdrop,
  type NaraMascotProps,
  type NaraPoseImage,
} from './naraTypes';

/** Soft clay renders of NARA (Blender source: docs/mascot/NARA.blend). */
const POSE_IMAGES: Record<NaraPoseImage, number> = {
  idle: require('../../../../assets/nara/nara-idle.webp'),
  blink: require('../../../../assets/nara/nara-blink.webp'),
  hello: require('../../../../assets/nara/nara-hello.webp'),
  think: require('../../../../assets/nara/nara-think.webp'),
  celebrate: require('../../../../assets/nara/nara-celebrate.webp'),
  oops: require('../../../../assets/nara/nara-oops.webp'),
  sleep: require('../../../../assets/nara/nara-sleep.webp'),
  point: require('../../../../assets/nara/nara-point.webp'),
  love: require('../../../../assets/nara/nara-love.webp'),
};

const BLINK_EVERY_MS = 3600;
const BLINK_HOLD_MS = 140;

const DEFAULT_POKE_LINES = [
  'Sebut "cepek" atau "200rb" juga aku paham!',
  'Tahan tombol Sahabat buat langsung ngomong!',
  '0 XP dari besar belanja. Quest bikin level cepat naik!',
  'Cek mode aman sebelum bagikan wondr Wrapped-mu!',
] as const;

const BACKDROP_BG: Record<Exclude<NaraBackdrop, 'none'>, string> = {
  ivory: naraColors.ivory,
  white: colors.bgPrimary,
  mist: naraColors.turquoiseMist,
};

/**
 * NARA mascot. Applies the Character Style Guide rules: minimum size, default pose per mood,
 * clear space and background contrast.
 */
export const NaraMascot = React.memo(function NaraMascot({
  variant = 'auto',
  mood,
  pose = 'standing',
  size,
  animated = false,
  backdrop = 'none',
  interactive = false,
  pokeLines,
  onPoke,
  accessibilityLabel = 'Maskot NARA Sahabat Wondr',
}: NaraMascotProps) {
  const defaultSize = variant === 'head' ? 36 : 96;
  const targetSize = size ?? defaultSize;

  const [isReacting, setIsReacting] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const reactTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effectiveMood = isReacting && targetSize >= 40 ? 'excited' : mood;
  const effectivePose = isReacting && pose === 'standing' ? 'waving' : pose;

  const resolved = resolveNaraPresentation({
    variant,
    mood: effectiveMood,
    pose: effectivePose,
    size: targetSize,
  });

  const reducedMotion = useReducedMotion();
  const floatY = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const tapScale = useSharedValue(1);

  useEffect(() => {
    return () => {
      if (reactTimerRef.current) {
        clearTimeout(reactTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!animated || reducedMotion) {
      cancelAnimation(floatY);
      cancelAnimation(pulseScale);
      floatY.set(0);
      pulseScale.set(1);
      return;
    }

    if (resolved.variant === 'full') {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-2.5, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
            withTiming(2.5, { duration: 1200, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        )
      );
      cancelAnimation(pulseScale);
      pulseScale.set(1);
    } else {
      cancelAnimation(floatY);
      floatY.set(0);
      pulseScale.set(
        withRepeat(
          withSequence(
            withTiming(1.04, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
            withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        )
      );
    }

    return () => {
      cancelAnimation(floatY);
      cancelAnimation(pulseScale);
    };
  }, [animated, floatY, pulseScale, reducedMotion, resolved.variant]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: floatY.get() },
      { scale: pulseScale.get() * tapScale.get() },
    ],
  }));

  const handlePoke = useCallback(() => {
    if (!interactive) return;

    if (!reducedMotion) {
      tapScale.set(
        withSequence(
          withTiming(0.92, { duration: 85 }),
          withSpring(1.09, { damping: 9, stiffness: 260 }),
          withSpring(1, { damping: 12, stiffness: 220 })
        )
      );
    }

    setIsReacting(true);
    setTipIndex((prev) => prev + 1);
    if (reactTimerRef.current) {
      clearTimeout(reactTimerRef.current);
    }
    reactTimerRef.current = setTimeout(() => {
      setIsReacting(false);
    }, 1800);

    onPoke?.();
  }, [interactive, onPoke, reducedMotion, tapScale]);

  const innerSize = Math.max(16, targetSize - resolved.clearSpace * 2);
  const shouldAnimate = (animated || isReacting) && !reducedMotion;

  const lines = pokeLines && pokeLines.length > 0 ? pokeLines : DEFAULT_POKE_LINES;
  const activeTip = lines[tipIndex % lines.length];

  const poseImage = resolveNaraPoseImage(resolved.mood, resolved.pose);
  const isBlinking = useBlink(shouldAnimate && resolved.variant === 'full' && poseImage === 'idle');

  const artwork =
    resolved.variant === 'head' ? (
      <NaraHeadSvg
        size={innerSize}
        mood={resolved.mood}
        showAccents={targetSize >= 40}
        animated={shouldAnimate}
      />
    ) : (
      <Image
        source={POSE_IMAGES[isBlinking ? 'blink' : poseImage]}
        style={{ width: innerSize, height: innerSize }}
        resizeMode="contain"
        fadeDuration={0}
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

  if (!interactive) {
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
  }

  return (
    <Pressable
      onPress={handlePoke}
      style={[styles.container, backdropStyle]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Ketuk untuk melihat reaksi dan tips dari NARA"
    >
      {isReacting ? (
        <View style={styles.tipBubble} pointerEvents="none">
          <Text style={styles.tipText} numberOfLines={2}>
            {activeTip}
          </Text>
        </View>
      ) : null}
      <Animated.View style={animatedStyle}>{artwork}</Animated.View>
    </Pressable>
  );
});

/** Swaps to the closed-eye render for a moment every few seconds while `enabled`. */
function useBlink(enabled: boolean): boolean {
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      setIsBlinking(true);
      holdTimer = setTimeout(() => setIsBlinking(false), BLINK_HOLD_MS);
    }, BLINK_EVERY_MS);
    return () => {
      clearInterval(interval);
      if (holdTimer) clearTimeout(holdTimer);
      setIsBlinking(false);
    };
  }, [enabled]);

  return enabled && isBlinking;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tipBubble: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: 6,
    minWidth: 148,
    maxWidth: 210,
    backgroundColor: naraColors.navy,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    zIndex: 30,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 6,
  },
  tipText: {
    ...typography.micro,
    color: colors.bgPrimary,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 14,
  },
});
