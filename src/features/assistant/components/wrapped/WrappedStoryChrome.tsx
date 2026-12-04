import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Pause, Play, X } from 'lucide-react-native';
import { WondrLogo } from '@/components';
import { colors, radius, spacing } from '@/theme';
import {
  WRAPPED_PROGRESS_BG,
  WRAPPED_SLIDE_KEYS,
  WRAPPED_TEXT_SUB,
  WRAPPED_TOTAL_SLIDES,
} from './wrappedTheme';

interface WrappedStoryChromeProps {
  slideIdx: number;
  accent: string;
  progressAnim: Animated.Value;
  isManualPaused: boolean;
  isPaused: boolean;
  onSelectSlide: (index: number) => void;
  onTogglePause: () => void;
  onClose: () => void;
  onNext: () => void;
}

/** Progress segments + top bar (close · wondr · pause) + bottom "Selanjutnya" hint. */
export function WrappedStoryChrome({
  slideIdx,
  accent,
  progressAnim,
  isManualPaused,
  isPaused,
  onSelectSlide,
  onTogglePause,
  onClose,
  onNext,
}: WrappedStoryChromeProps) {
  const insets = useSafeAreaInsets();
  const isLast = slideIdx === WRAPPED_TOTAL_SLIDES - 1;
  const animatedWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <>
      <SafeAreaView pointerEvents="box-none" edges={['top']} style={styles.top}>
        <View style={styles.progressRow}>
          {WRAPPED_SLIDE_KEYS.map((key, idx) => (
            <Pressable
              key={key}
              onPress={() => onSelectSlide(idx)}
              style={styles.progressTrackWrap}
              accessibilityLabel={`Ke slide ${idx + 1}`}
            >
              <View style={styles.progressTrackBg}>
                {idx < slideIdx ? (
                  <View style={[styles.progressFill, { backgroundColor: accent }]} />
                ) : idx === slideIdx ? (
                  <Animated.View
                    style={[
                      styles.progressFill,
                      { backgroundColor: accent, width: isLast ? '100%' : animatedWidth },
                    ]}
                  />
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>

        <View style={styles.topBar}>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.controlBtn, pressed && styles.pressed]}
            accessibilityLabel="Tutup wondr Wrapped"
          >
            <X size={18} color={colors.bgPrimary} />
          </Pressable>

          <WondrLogo variant="white" size="sm" />

          {isLast ? (
            <View style={styles.controlBtnSpacer} />
          ) : (
            <Pressable
              onPress={onTogglePause}
              style={({ pressed }) => [styles.controlBtn, pressed && styles.pressed]}
              accessibilityLabel={isManualPaused ? 'Lanjutkan otomatis' : 'Jeda otomatis'}
            >
              {isManualPaused ? (
                <Play size={16} color={colors.bgPrimary} />
              ) : (
                <Pause size={16} color={colors.bgPrimary} />
              )}
            </Pressable>
          )}
        </View>
      </SafeAreaView>

      <View
        pointerEvents="box-none"
        style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}
      >
        {isLast ? null : (
          <Pressable
            onPress={onNext}
            style={({ pressed }) => [styles.nextHint, pressed && styles.pressed]}
            accessibilityLabel="Slide berikutnya"
          >
            <Text style={styles.nextText}>{isPaused ? 'Dijeda' : 'Selanjutnya'}</Text>
            <ChevronRight size={14} color={WRAPPED_TEXT_SUB} />
          </Pressable>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  progressTrackWrap: {
    flex: 1,
    paddingVertical: 5,
  },
  progressTrackBg: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: WRAPPED_PROGRESS_BG,
  },
  progressFill: {
    height: '100%',
    width: '100%',
    borderRadius: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  controlBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtnSpacer: {
    width: 38,
    height: 38,
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  nextHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  nextText: {
    fontSize: 12,
    fontWeight: '700',
    color: WRAPPED_TEXT_SUB,
  },
  pressed: {
    opacity: 0.78,
  },
});
