import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  useWindowDimensions,
  type FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  cancelAnimation,
  Easing,
  runOnJS,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import {
  WRAPPED_SLIDE_DURATION_MS,
  WRAPPED_TOTAL_SLIDES,
  type WrappedSlideKey,
} from '../components/wrapped/wrappedTheme';

/**
 * Horizontal story engine: current slide, auto-advance progress, hold / manual pause and
 * navigation. Presentation-free so the screen shell stays thin. `isExternallyPaused` freezes the
 * story while an overlay (e.g. the share sheet) is open.
 *
 * The progress bar runs on the UI thread (Reanimated), so a slide's 7 s timer costs the JS thread
 * nothing; only the slide change itself goes back to JS.
 */
export type WrappedProgress = SharedValue<number>;

export function useWrappedStoryController(isReady: boolean, isExternallyPaused = false) {
  const [slideIdx, setSlideIdx] = useState(0);
  const { width: screenWidth } = useWindowDimensions();
  const [isManualPaused, setIsManualPaused] = useState(false);
  const [isHolding, setIsHoldingState] = useState(false);

  const flatListRef = useRef<FlatList<WrappedSlideKey>>(null);
  const [scrollX] = useState(() => new Animated.Value(0));
  const progress = useSharedValue(0);
  const currentSlideRef = useRef(0);
  const isHoldingRef = useRef(false);

  /** Touch start/end fire on every tap; only re-render when the hold state really changes. */
  const setIsHolding = useCallback((next: boolean) => {
    if (isHoldingRef.current === next) return;
    isHoldingRef.current = next;
    setIsHoldingState(next);
  }, []);

  const isLastSlide = slideIdx === WRAPPED_TOTAL_SLIDES - 1;
  const isPaused = isManualPaused || isHolding || isExternallyPaused;
  const isAutoAdvancePaused = !isReady || isPaused || isLastSlide;

  const scrollToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(WRAPPED_TOTAL_SLIDES - 1, nextIndex));
      currentSlideRef.current = clamped;
      cancelAnimation(progress);
      progress.set(0);
      setSlideIdx(clamped);
      flatListRef.current?.scrollToIndex({ index: clamped, animated: true });
    },
    [progress]
  );

  const goNext = useCallback(() => {
    if (currentSlideRef.current < WRAPPED_TOTAL_SLIDES - 1) {
      scrollToSlide(currentSlideRef.current + 1);
    }
  }, [scrollToSlide]);

  const goPrev = useCallback(() => {
    if (currentSlideRef.current > 0) {
      scrollToSlide(currentSlideRef.current - 1);
    }
  }, [scrollToSlide]);

  useEffect(() => {
    if (isAutoAdvancePaused) {
      cancelAnimation(progress);
      return;
    }

    // Resume from where a hold / pause left the bar.
    const remainingMs = Math.max(180, Math.round((1 - progress.get()) * WRAPPED_SLIDE_DURATION_MS));
    progress.set(
      withTiming(1, { duration: remainingMs, easing: Easing.linear }, (finished) => {
        if (finished) runOnJS(goNext)();
      })
    );

    return () => cancelAnimation(progress);
  }, [goNext, isAutoAdvancePaused, progress, slideIdx]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextIdx = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
      if (nextIdx !== currentSlideRef.current) {
        currentSlideRef.current = nextIdx;
        cancelAnimation(progress);
        progress.set(0);
        setSlideIdx(nextIdx);
      }
      setIsHolding(false);
    },
    [progress, screenWidth, setIsHolding]
  );

  const toggleManualPause = useCallback(() => setIsManualPaused((prev) => !prev), []);

  return {
    slideIdx,
    isLastSlide,
    isManualPaused,
    isHolding,
    isPaused,
    flatListRef,
    scrollX,
    progress,
    setIsHolding,
    toggleManualPause,
    goNext,
    goPrev,
    scrollToSlide,
    handleMomentumScrollEnd,
  };
}
