import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Pause, Play, Share2, X } from 'lucide-react-native';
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
  /** 0 → 1 progress of the active slide, animated on the UI thread. */
  progress: SharedValue<number>;
  isManualPaused: boolean;
  isPaused: boolean;
  onSelectSlide: (index: number) => void;
  onTogglePause: () => void;
  onClose: () => void;
  onNext: () => void;
  onShare: () => void;
}

/** Progress segments + top bar (close · wondr · pause) + bottom "Bagikan" / "Selanjutnya" pills. */
export function WrappedStoryChrome({
  slideIdx,
  accent,
  progress,
  isManualPaused,
  isPaused,
  onSelectSlide,
  onTogglePause,
  onClose,
  onNext,
  onShare,
}: WrappedStoryChromeProps) {
  const insets = useSafeAreaInsets();
  const isLast = slideIdx === WRAPPED_TOTAL_SLIDES - 1;
  const activeFillStyle = useAnimatedStyle(() => ({
    width: isLast ? '100%' : `${progress.get() * 100}%`,
  }));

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
                    style={[styles.progressFill, { backgroundColor: accent }, activeFillStyle]}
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
          <View style={styles.bottomRow}>
            <Pressable
              onPress={onShare}
              style={({ pressed }) => [styles.shareHint, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Bagikan slide ini sebagai gambar"
            >
              <Share2 size={14} color={colors.bgPrimary} />
              <Text style={styles.shareText}>Bagikan</Text>
            </Pressable>
            <Pressable
              onPress={onNext}
              style={({ pressed }) => [styles.nextHint, pressed && styles.pressed]}
              accessibilityLabel="Slide berikutnya"
            >
              <Text style={styles.nextText}>{isPaused ? 'Dijeda' : 'Selanjutnya'}</Text>
              <ChevronRight size={14} color={WRAPPED_TEXT_SUB} />
            </Pressable>
          </View>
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
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  shareHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  shareText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.bgPrimary,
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
