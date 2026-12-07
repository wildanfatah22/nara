import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  type FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  WRAPPED_SCREEN_WIDTH,
  WRAPPED_SLIDE_DURATION_MS,
  WRAPPED_TOTAL_SLIDES,
  type WrappedSlideKey,
} from '../components/wrapped/wrappedTheme';

/**
 * Horizontal story engine: current slide, auto-advance progress, hold / manual pause and
 * navigation. Presentation-free so the screen shell stays thin. `isExternallyPaused` freezes the
 * story while an overlay (e.g. the share sheet) is open.
 */
export function useWrappedStoryController(isReady: boolean, isExternallyPaused = false) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [isManualPaused, setIsManualPaused] = useState(false);
  const [isHolding, setIsHolding] = useState(false);

  const flatListRef = useRef<FlatList<WrappedSlideKey>>(null);
  const [scrollX] = useState(() => new Animated.Value(0));
  const [progressAnim] = useState(() => new Animated.Value(0));
  const progressValRef = useRef(0);
  const currentSlideRef = useRef(0);

  const isLastSlide = slideIdx === WRAPPED_TOTAL_SLIDES - 1;
  const isPaused = isManualPaused || isHolding || isExternallyPaused;
  const isAutoAdvancePaused = !isReady || isPaused || isLastSlide;

  const scrollToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(WRAPPED_TOTAL_SLIDES - 1, nextIndex));
      currentSlideRef.current = clamped;
      progressValRef.current = 0;
      progressAnim.setValue(0);
      setSlideIdx(clamped);
      flatListRef.current?.scrollToIndex({ index: clamped, animated: true });
    },
    [progressAnim]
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
    const id = progressAnim.addListener(({ value }) => {
      progressValRef.current = value;
    });
    return () => progressAnim.removeListener(id);
  }, [progressAnim]);

  useEffect(() => {
    if (isAutoAdvancePaused) {
      progressAnim.stopAnimation();
      return;
    }

    const remainingMs = Math.max(
      180,
      Math.round((1 - progressValRef.current) * WRAPPED_SLIDE_DURATION_MS)
    );
    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: remainingMs,
      easing: Easing.linear,
      useNativeDriver: false,
    });

    anim.start(({ finished }) => {
      if (finished) {
        goNext();
      }
    });

    return () => {
      anim.stop();
    };
  }, [goNext, isAutoAdvancePaused, progressAnim, slideIdx]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextIdx = Math.round(event.nativeEvent.contentOffset.x / WRAPPED_SCREEN_WIDTH);
      if (nextIdx !== currentSlideRef.current) {
        currentSlideRef.current = nextIdx;
        progressValRef.current = 0;
        progressAnim.setValue(0);
        setSlideIdx(nextIdx);
      }
      setIsHolding(false);
    },
    [progressAnim]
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
    progressAnim,
    setIsHolding,
    toggleManualPause,
    goNext,
    goPrev,
    scrollToSlide,
    handleMomentumScrollEnd,
  };
}
