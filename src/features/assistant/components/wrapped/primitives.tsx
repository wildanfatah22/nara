import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { ArrowUpRight } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';
import { formatThousandsID } from '@/utils/formatters';
import { useCountUp } from '../../hooks/useCountUp';
import type { StoryBeat } from '../../utils/wrappedPresentation';
import { wrappedText } from './wrappedTheme';

const QUESTION_START_OFFSET = 96;

interface RevealBlockProps {
  show: boolean;
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Fades + slides its children in when `show` turns true (and back out when it turns false). */
export function RevealBlock({ show, delayMs = 0, style, children }: RevealBlockProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      show
        ? withDelay(delayMs, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }))
        : withTiming(0, { duration: 160 })
    );
    return () => cancelAnimation(progress);
  }, [delayMs, progress, show]);

  const animatedStyle = useAnimatedStyle(() => {
    const value = progress.get();
    return {
      opacity: value,
      transform: [{ translateY: (1 - value) * 18 }],
    };
  });

  return (
    <Animated.View pointerEvents={show ? 'auto' : 'none'} style={[animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}

interface QuestionTextProps {
  text: string;
  beat: StoryBeat;
  color: string;
}

/** Question sits low and large on beat 0, then glides up as the answer arrives. */
export function QuestionText({ text, beat, color }: QuestionTextProps) {
  const offset = useSharedValue(QUESTION_START_OFFSET);

  useEffect(() => {
    offset.set(
      withTiming(beat >= 1 ? 0 : QUESTION_START_OFFSET, {
        duration: 520,
        easing: Easing.out(Easing.cubic),
      })
    );
    return () => cancelAnimation(offset);
  }, [beat, offset]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));

  return (
    <Animated.Text style={[wrappedText.question, { color }, animatedStyle]}>{text}</Animated.Text>
  );
}

interface CountUpNumberProps {
  value: number;
  active: boolean;
  color: string;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  size?: 'huge' | 'big';
  style?: StyleProp<TextStyle>;
}

/** Big animated number. Formats with Indonesian separators (1.234 / 38,5). */
export function CountUpNumber({
  value,
  active,
  color,
  decimals = 0,
  prefix = '',
  suffix = '',
  size = 'huge',
  style,
}: CountUpNumberProps) {
  const current = useCountUp(value, active, { decimals });
  const text =
    decimals > 0 ? current.toFixed(decimals).replace('.', ',') : formatThousandsID(current);

  return (
    <Text
      accessibilityLabel={`${prefix}${decimals > 0 ? value.toFixed(decimals).replace('.', ',') : formatThousandsID(value)}${suffix}`}
      style={[size === 'huge' ? wrappedText.hugeNumber : wrappedText.bigNumber, { color }, style]}
    >
      {prefix}
      {text}
      {suffix}
    </Text>
  );
}

interface WrappedCtaButtonProps {
  label: string;
  onPress: () => void;
  accent: string;
}

export function WrappedCtaButton({ label, onPress, accent }: WrappedCtaButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.cta, { backgroundColor: accent }, pressed && styles.pressed]}
    >
      <Text style={styles.ctaText} numberOfLines={1}>
        {label}
      </Text>
      <ArrowUpRight size={16} color={colors.textPrimary} />
    </Pressable>
  );
}

export function GlassCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.pill,
    maxWidth: '100%',
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  glass: {
    width: '100%',
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    gap: 4,
  },
  pressed: {
    opacity: 0.8,
  },
});
