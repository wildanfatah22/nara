import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { NaraMascot, WondrLogo } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

// Long enough for NARA's wave to register before moving on to PreLogin.
const SPLASH_DURATION_MS = 2400;
// Hero mascot, Duolingo-style splash (product decision): big NARA in the center, logo at the bottom.
// Intentional exception to the mascot guide's "NARA smaller than the logo" rule for this screen only.
const NARA_SPLASH_SIZE = 220;

export function SplashScreen({ navigation }: Props) {
  const setHasSeenSplash = useUiStore((s) => s.setHasSeenSplash);
  const accentOpacity = useSharedValue(0);
  const accentScale = useSharedValue(0.85);
  const naraOpacity = useSharedValue(0);
  const naraScale = useSharedValue(0.85);

  useEffect(() => {
    accentOpacity.value = withDelay(250, withTiming(1, { duration: 450 }));
    accentScale.value = withDelay(250, withTiming(1, { duration: 450 }));
    naraOpacity.value = withDelay(150, withTiming(1, { duration: 450 }));
    naraScale.value = withDelay(150, withTiming(1, { duration: 450 }));

    const timer = setTimeout(() => {
      setHasSeenSplash();
      navigation.replace('PreLogin');
    }, SPLASH_DURATION_MS);

    return () => clearTimeout(timer);
  }, [accentOpacity, accentScale, naraOpacity, naraScale, navigation, setHasSeenSplash]);

  const accentStyle = useAnimatedStyle(() => ({
    opacity: accentOpacity.value,
    transform: [{ scale: accentScale.value }],
  }));

  const naraStyle = useAnimatedStyle(() => ({
    opacity: naraOpacity.value,
    transform: [{ scale: naraScale.value }],
  }));

  return (
    <View style={styles.root}>
      {/* Organic corner color shapes matching wondr.mp4 */}
      <Animated.View style={[styles.topRightLime, accentStyle]} />
      <Animated.View style={[styles.bottomLeftTeal, accentStyle]} />
      <Animated.View style={[styles.bottomRightPurple, accentStyle]} />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <Animated.View style={naraStyle}>
            <NaraMascot
              variant="full"
              mood="happy"
              pose="waving"
              size={NARA_SPLASH_SIZE}
              animated
              accessibilityLabel="NARA melambai menyapa"
            />
          </Animated.View>
        </View>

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
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
