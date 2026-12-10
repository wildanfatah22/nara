import React, { useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '@/theme';

interface BrandedLoaderProps {
  visible?: boolean;
  variant?: 'light' | 'overlay';
}

const RING_COLORS = [colors.brandOrange, colors.brandPurple, colors.brandLime] as const;

/**
 * Signature wondr loader: rotating colored ring above a horizontal teal bar.
 */
export function BrandedLoader({ visible = true, variant = 'light' }: BrandedLoaderProps) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    // Hidden loaders stay mounted on some screens; stop the infinite spin so it doesn't keep
    // running on the UI thread.
    if (!visible) {
      cancelAnimation(rotation);
      return;
    }
    rotation.set(0);
    rotation.set(withRepeat(withTiming(360, { duration: 1100, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(rotation);
  }, [visible, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  const loaderSpinner = (
    <View style={styles.centerBox}>
      <Animated.View style={animatedStyle}>
        <Svg width={44} height={44} viewBox="0 0 44 44">
          <Circle
            cx={22}
            cy={22}
            r={16}
            stroke={RING_COLORS[0]}
            strokeWidth={6}
            strokeDasharray="68 40"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
      <View style={styles.tealBar} />
    </View>
  );

  if (variant === 'overlay') {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        hardwareAccelerated
      >
        <View style={styles.overlayModal}>{loaderSpinner}</View>
      </Modal>
    );
  }

  if (!visible) return null;

  return (
    <View style={[styles.backdrop, styles.lightBg]} pointerEvents="auto">
      {loaderSpinner}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 90,
  },
  lightBg: {
    backgroundColor: colors.bgPrimary,
  },
  overlayModal: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.overlayBackdrop,
  },
  centerBox: {
    alignItems: 'center',
    gap: 8,
  },
  tealBar: {
    width: 34,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.brandTeal,
  },
});
