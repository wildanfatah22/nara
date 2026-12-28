import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { NaraMascot, WondrLogo } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

// Long enough for NARA to land and wave before moving on to PreLogin.
const SPLASH_DURATION_MS = 2600;
// Hero mascot, Duolingo-style splash (product decision): big NARA in the center, logo at the bottom.
// Intentional exception to the mascot guide's "NARA smaller than the logo" rule for this screen only.
const NARA_SPLASH_SIZE = 264;
/** NARA lands first, then waves: one beat, so the greeting reads as a reaction. */
const WAVE_AT_MS = 900;

export function SplashScreen({ navigation }: Props) {
  const setHasSeenSplash = useUiStore((s) => s.setHasSeenSplash);
  const accentOpacity = useSharedValue(0);
  const accentScale = useSharedValue(0.85);
  const naraOpacity = useSharedValue(0);
  const naraLift = useSharedValue(48);
  const naraSquash = useSharedValue(1);
  const reducedMotion = useReducedMotion();
  const [isWaving, setIsWaving] = useState(false);

  useEffect(() => {
    accentOpacity.set(withDelay(250, withTiming(1, { duration: 450 })));
    accentScale.set(withDelay(250, withTiming(1, { duration: 450 })));
    naraOpacity.set(withDelay(150, withTiming(1, { duration: 300 })));
    if (reducedMotion) {
      naraLift.set(0);
    } else {
      // Rise in, then a small squash on landing.
      naraLift.set(withDelay(150, withSpring(0, { damping: 11, stiffness: 140 })));
      naraSquash.set(
        withDelay(
          520,
          withSequence(
            withTiming(0.94, { duration: 110 }),
            withSpring(1, { damping: 8, stiffness: 260 })
          )
        )
      );
    }

    const waveTimer = setTimeout(() => setIsWaving(true), WAVE_AT_MS);
    const leaveTimer = setTimeout(() => {
      setHasSeenSplash();
      navigation.replace('PreLogin');
    }, SPLASH_DURATION_MS);

    return () => {
      clearTimeout(waveTimer);
      clearTimeout(leaveTimer);
    };
  }, [
    accentOpacity,
    accentScale,
    naraLift,
    naraOpacity,
    naraSquash,
    navigation,
    reducedMotion,
    setHasSeenSplash,
  ]);

  const accentStyle = useAnimatedStyle(() => ({
    opacity: accentOpacity.get(),
    transform: [{ scale: accentScale.get() }],
  }));

  const naraStyle = useAnimatedStyle(() => {
    const squash = naraSquash.get();
    return {
      opacity: naraOpacity.get(),
      transform: [
        { translateY: naraLift.get() },
        { scaleY: squash },
        { scaleX: 2 - squash },
      ],
    };
  });

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: naraOpacity.get() * 0.55,
    transform: [{ scaleX: 1 - naraLift.get() / 120 }],
  }));

  return (
    <View style={styles.root}>
      {/* Corner color shapes from wondr.mp4 */}
      <Animated.View style={[styles.topRightLime, accentStyle]} />
      <Animated.View style={[styles.bottomLeftTeal, accentStyle]} />
      <Animated.View style={[styles.bottomRightPurple, accentStyle]} />

      {/* Centred on the whole screen, like the native splash, so the hand-off doesn't jump. */}
      <View style={styles.center}>
        <Animated.View style={[styles.groundShadow, shadowStyle]} />
        <Animated.View style={naraStyle}>
          <NaraMascot
            variant="full"
            mood="happy"
            pose={isWaving ? 'waving' : 'standing'}
            size={NARA_SPLASH_SIZE}
            animated={!isWaving}
            accessibilityLabel="NARA melambai menyapa"
          />
        </Animated.View>
      </View>

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.footer}>
          <WondrLogo variant="white" size="md" />
          <Animated.View style={accentStyle}>
            <Text style={styles.legalText}>
              PT Bank Negara Indonesia (Persero) Tbk berizin dan diawasi oleh Otoritas Jasa
              Keuangan (OJK) &amp; Bank Indonesia (BI) serta merupakan peserta penjaminan Lembaga
              Penjamin Simpanan (LPS).
            </Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.brandOrange,
    overflow: 'hidden',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.xl,
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Soft contact shadow under NARA's feet, so it stands on the screen instead of floating. */
  groundShadow: {
    position: 'absolute',
    top: '50%',
    marginTop: Math.round(NARA_SPLASH_SIZE * 0.39) - 8,
    width: NARA_SPLASH_SIZE * 0.42,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.brandOrangeDark,
  },
  footer: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  legalText: {
    ...typography.micro,
    color: colors.bgPrimary,
    textAlign: 'center',
    opacity: 0.92,
    lineHeight: 15,
  },
  topRightLime: {
    position: 'absolute',
    top: -60,
    right: -70,
    width: 240,
    height: 220,
    borderRadius: 120,
    backgroundColor: colors.brandLime,
  },
  bottomLeftTeal: {
    position: 'absolute',
    bottom: -90,
    left: -60,
    width: 300,
    height: 260,
    borderRadius: 140,
    backgroundColor: colors.brandTeal,
  },
  bottomRightPurple: {
    position: 'absolute',
    bottom: -50,
    right: -70,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.brandPurple,
  },
});
