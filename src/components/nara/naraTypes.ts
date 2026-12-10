export type NaraMood =
  | 'happy'
  | 'excited'
  | 'curious'
  | 'confident'
  | 'thinking'
  | 'surprised'
  | 'calm'
  | 'concerned'
  | 'encouraging';

export type NaraPose =
  | 'standing'
  | 'walking'
  | 'waving'
  | 'flying'
  | 'pointing'
  | 'celebrating'
  | 'holding'
  | 'explaining';

export type NaraVariant = 'auto' | 'head' | 'full';
export type NaraProp = 'none' | 'coin' | 'card' | 'chart' | 'shield';
export type NaraBackdrop = 'none' | 'ivory' | 'white' | 'mist';

export interface NaraMascotProps {
  variant?: NaraVariant;
  mood?: NaraMood;
  pose?: NaraPose;
  /** Target box size in px (longest side). Defaults to 96 for full, 36 for head. */
  size?: number;
  /** Enable lightweight GPU micro-animation (float / blink / wave). */
  animated?: boolean;
  /** Contrast container behind NARA (required on teal/dark surfaces per Style Guide). */
  backdrop?: NaraBackdrop;
  /** Enables tap-to-react spring bounce, momentary expression shift, and micro-tip tooltip. */
  interactive?: boolean;
  /** Optional custom micro-tip phrases shown when tapped (requires interactive=true). */
  pokeLines?: readonly string[];
  /** Optional callback fired when NARA is tapped in interactive mode. */
  onPoke?: () => void;
  accessibilityLabel?: string;
}

export interface ResolvedNaraPresentation {
  variant: 'head' | 'full';
  mood: NaraMood;
  pose: NaraPose;
  clearSpace: number;
}

const DEFAULT_MOOD_BY_POSE: Partial<Record<NaraPose, NaraMood>> = {
  flying: 'excited',
  celebrating: 'excited',
  pointing: 'confident',
  explaining: 'confident',
};

/**
 * Enforces NARA Character Style Guide rules (Page 6 & Page 8):
 * - Below 40px: force head-only in the happy expression for legibility.
 * - Auto variant: head below 72px, full body at 72px and above.
 * - Default mood-pose pairing when mood is not explicitly provided.
 * - Minimum clear space margin around crest, wings, and tail streamers.
 */
export function resolveNaraPresentation(params: {
  variant?: NaraVariant;
  mood?: NaraMood;
  pose?: NaraPose;
  size: number;
}): ResolvedNaraPresentation {
  const { variant = 'auto', mood, pose = 'standing', size } = params;

  const resolvedVariant: 'head' | 'full' =
    size < 40
      ? 'head'
      : variant === 'auto'
        ? size < 72
          ? 'head'
          : 'full'
        : variant;

  const defaultMood = DEFAULT_MOOD_BY_POSE[pose] ?? 'happy';
  const resolvedMood: NaraMood = size < 40 ? 'happy' : (mood ?? defaultMood);
  const clearSpace = Math.max(2, Math.round(size * 0.06));

  return {
    variant: resolvedVariant,
    mood: resolvedMood,
    pose,
    clearSpace,
  };
}

/** The rendered full-body poses (soft clay renders in assets/nara/). */
export type NaraPoseImage =
  | 'idle'
  | 'blink'
  | 'hello'
  | 'think'
  | 'celebrate'
  | 'oops'
  | 'sleep'
  | 'point'
  | 'love';

/**
 * Picks the full-body render for a mood + pose. Waving always reads as hello; otherwise the
 * mood wins when it changes the face (worried, thinking), then the pose decides the wings.
 */
export function resolveNaraPoseImage(mood: NaraMood, pose: NaraPose): NaraPoseImage {
  if (pose === 'waving') return 'hello';
  if (mood === 'concerned' || mood === 'surprised') return 'oops';
  if (mood === 'thinking' || mood === 'curious') return 'think';
  if (pose === 'celebrating' || pose === 'flying' || mood === 'excited') return 'celebrate';
  if (pose === 'pointing' || pose === 'explaining') return 'point';
  if (mood === 'encouraging') return 'love';
  return 'idle';
}
