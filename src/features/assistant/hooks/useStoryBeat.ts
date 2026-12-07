import { useEffect, useRef, useState } from 'react';
import {
  BEAT_DETAIL_MS,
  BEAT_REVEAL_MS,
  getBeatForElapsed,
  type StoryBeat,
} from '../utils/wrappedPresentation';

/**
 * Drives the "question → answer → details" rhythm of a Wrapped story.
 * Time only advances while the slide is active and not paused (hold / manual pause),
 * and restarts from the question whenever the slide becomes active again.
 */
export function useStoryBeat(isActive: boolean, isPaused: boolean): StoryBeat {
  const [beat, setBeat] = useState<StoryBeat>(0);
  const elapsedRef = useRef(0);

  // Back to the question as soon as the slide is left.
  const [wasActive, setWasActive] = useState(isActive);
  if (isActive !== wasActive) {
    setWasActive(isActive);
    if (!isActive) setBeat(0);
  }

  useEffect(() => {
    if (!isActive) elapsedRef.current = 0;
  }, [isActive]);

  useEffect(() => {
    if (!isActive || isPaused) return;

    const base = elapsedRef.current;
    const startedAt = Date.now();
    setBeat(getBeatForElapsed(base));

    const timers: ReturnType<typeof setTimeout>[] = [];
    if (base < BEAT_REVEAL_MS) {
      timers.push(setTimeout(() => setBeat(1), BEAT_REVEAL_MS - base));
    }
    if (base < BEAT_DETAIL_MS) {
      timers.push(setTimeout(() => setBeat(2), BEAT_DETAIL_MS - base));
    }

    return () => {
      timers.forEach(clearTimeout);
      elapsedRef.current = base + (Date.now() - startedAt);
    };
  }, [isActive, isPaused]);

  return beat;
}
