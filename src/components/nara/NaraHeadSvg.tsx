import React, { useEffect, useId } from 'react';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { naraColors } from '@/theme';
import type { NaraMood } from './naraTypes';

const AnimatedG = Animated.createAnimatedComponent(G);

interface NaraHeadGroupProps {
  mood?: NaraMood;
  showAccents?: boolean;
  animated?: boolean;
  crestGradId: string;
  headGradId: string;
}

/**
 * Shared SVG <Defs> gradients for NARA's crest and head.
 */
export function NaraHeadDefs({
  crestGradId,
  headGradId,
}: {
  crestGradId: string;
  headGradId: string;
}) {
  return (
    <>
      <LinearGradient id={crestGradId} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor={naraColors.orange} />
        <Stop offset="55%" stopColor={naraColors.orangeDeep} />
        <Stop offset="100%" stopColor={naraColors.navy} />
      </LinearGradient>
      <LinearGradient id={headGradId} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
        <Stop offset="0%" stopColor={naraColors.turquoiseHighlight} />
        <Stop offset="45%" stopColor={naraColors.turquoise} />
        <Stop offset="100%" stopColor={naraColors.turquoiseDeep} />
      </LinearGradient>
    </>
  );
}

/**
 * Modular SVG <G> layer for NARA's head & 3-feather crest across all 9 moods.
 * Coordinate space: 120 x 124.
 */
export function NaraHeadGroup({
  mood = 'happy',
  showAccents = true,
  animated = false,
  crestGradId,
  headGradId,
}: NaraHeadGroupProps) {
  const blinkScaleY = useSharedValue(1);

  useEffect(() => {
    if (!animated || mood === 'calm') {
      blinkScaleY.value = 1;
      return;
    }

    blinkScaleY.value = withRepeat(
      withSequence(
        withDelay(3400, withTiming(0.08, { duration: 75 })),
        withTiming(1, { duration: 95 })
      ),
      -1,
      false
    );
  }, [animated, blinkScaleY, mood]);

  const eyesAnimatedProps = useAnimatedProps(() => ({
    transform: [
      { translateY: 72.5 * (1 - blinkScaleY.value) },
      { scaleY: blinkScaleY.value },
    ],
  }));
  const renderBrows = () => {
    switch (mood) {
      case 'excited':
      case 'surprised':
        return (
          <G stroke={naraColors.navy} strokeWidth={2.7} strokeLinecap="round" fill="none">
            <Path d="M 33 54 Q 42 47 51 53" />
            <Path d="M 69 53 Q 78 47 87 54" />
          </G>
        );
      case 'curious':
        return (
          <G stroke={naraColors.navy} strokeWidth={2.7} strokeLinecap="round" fill="none">
            <Path d="M 34 57 Q 42 54 50 56" />
            <Path d="M 69 52 Q 78 46 87 52" />
          </G>
        );
      case 'confident':
        return (
          <G stroke={naraColors.navy} strokeWidth={2.9} strokeLinecap="round" fill="none">
            <Path d="M 33 54 L 51 59" />
            <Path d="M 87 54 L 69 59" />
          </G>
        );
      case 'thinking':
        return (
          <G stroke={naraColors.navy} strokeWidth={2.7} strokeLinecap="round" fill="none">
            <Path d="M 33 54 Q 42 49 51 54" />
            <Path d="M 69 57 Q 78 55 86 57" />
          </G>
        );
      case 'concerned':
        return (
          <G stroke={naraColors.navy} strokeWidth={2.7} strokeLinecap="round" fill="none">
            <Path d="M 33 60 Q 42 58 50 53" />
            <Path d="M 87 60 Q 78 58 70 53" />
          </G>
        );
      case 'calm':
        return (
          <G stroke={naraColors.navy} strokeWidth={2.5} strokeLinecap="round" fill="none">
            <Path d="M 34 58 Q 42 55 50 57" />
            <Path d="M 70 57 Q 78 55 86 58" />
          </G>
        );
      case 'happy':
      case 'encouraging':
      default:
        return (
          <G stroke={naraColors.navy} strokeWidth={2.7} strokeLinecap="round" fill="none">
            <Path d="M 34 57 Q 42 52 50 56" />
            <Path d="M 70 56 Q 78 52 86 57" />
          </G>
        );
    }
  };

  const renderEyes = () => {
    if (mood === 'calm') {
      return (
        <G>
          <Path
            d="M 34 73 Q 42.5 67 51 73"
            stroke={naraColors.navy}
            strokeWidth={3.2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 36 74.5 Q 42.5 78 49 74.5"
            stroke={naraColors.navy}
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 69 73 Q 77.5 67 86 73"
            stroke={naraColors.navy}
            strokeWidth={3.2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 71 74.5 Q 77.5 78 84 74.5"
            stroke={naraColors.navy}
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      );
    }

    const hlShiftX = mood === 'thinking' ? -1.4 : 0;
    const hlShiftY = mood === 'thinking' ? -1.4 : 0;
    const eyeRy = mood === 'surprised' ? 11.5 : mood === 'concerned' ? 9.5 : 10.5;

    return (
      <AnimatedG animatedProps={eyesAnimatedProps}>
        <Ellipse cx={42.5} cy={72.5} rx={8.6} ry={eyeRy} fill={naraColors.navy} />
        <Circle cx={39.6 + hlShiftX} cy={68.8 + hlShiftY} r={3.1} fill="#FFFFFF" />
        <Circle cx={45.6 + hlShiftX * 0.5} cy={76.5 + hlShiftY * 0.5} r={1.4} fill="#FFFFFF" />

        <Ellipse cx={77.5} cy={72.5} rx={8.6} ry={eyeRy} fill={naraColors.navy} />
        <Circle cx={74.6 + hlShiftX} cy={68.8 + hlShiftY} r={3.1} fill="#FFFFFF" />
        <Circle cx={80.6 + hlShiftX * 0.5} cy={76.5 + hlShiftY * 0.5} r={1.4} fill="#FFFFFF" />
      </AnimatedG>
    );
  };

  const renderBeak = () => {
    switch (mood) {
      case 'confident':
      case 'calm':
        return (
          <G>
            <Path
              d="M 52.5 79 Q 60 72 67.5 79 Q 60 86.5 52.5 79 Z"
              fill={naraColors.orange}
            />
            <Path
              d="M 54.5 80.5 Q 60 84.5 65.5 80.5"
              stroke={naraColors.orangeTextOnIvory}
              strokeWidth={1.6}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={57.6} cy={77.2} r={0.8} fill={naraColors.orangeTextOnIvory} />
            <Circle cx={62.4} cy={77.2} r={0.8} fill={naraColors.orangeTextOnIvory} />
          </G>
        );
      case 'curious':
      case 'thinking':
        return (
          <G>
            <Path
              d="M 53 78.5 Q 60 72 67 78.5 Q 60 83.5 53 78.5 Z"
              fill={naraColors.orange}
            />
            <Ellipse cx={60} cy={84.5} rx={2.5} ry={2.9} fill={naraColors.orangeTextOnIvory} />
            <Circle cx={57.8} cy={76.8} r={0.75} fill={naraColors.orangeTextOnIvory} />
            <Circle cx={62.2} cy={76.8} r={0.75} fill={naraColors.orangeTextOnIvory} />
          </G>
        );
      case 'surprised':
        return (
          <G>
            <Path
              d="M 52.5 78 Q 60 71.5 67.5 78 Q 60 82.5 52.5 78 Z"
              fill={naraColors.orange}
            />
            <Ellipse cx={60} cy={86} rx={3.6} ry={4.8} fill={naraColors.orangeTextOnIvory} />
            <Circle cx={57.8} cy={76.5} r={0.75} fill={naraColors.orangeTextOnIvory} />
            <Circle cx={62.2} cy={76.5} r={0.75} fill={naraColors.orangeTextOnIvory} />
          </G>
        );
      case 'concerned':
        return (
          <G>
            <Path
              d="M 53 79 Q 60 72.5 67 79 Q 60 84 53 79 Z"
              fill={naraColors.orange}
            />
            <Path
              d="M 55.5 87 Q 60 83.5 64.5 87"
              stroke={naraColors.orangeTextOnIvory}
              strokeWidth={1.7}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={57.8} cy={77} r={0.75} fill={naraColors.orangeTextOnIvory} />
            <Circle cx={62.2} cy={77} r={0.75} fill={naraColors.orangeTextOnIvory} />
          </G>
        );
      case 'excited':
        return (
          <G>
            <Path
              d="M 52.5 78.5 Q 60 89.5 67.5 78.5 Z"
              fill={naraColors.orangeTextOnIvory}
            />
            <Path
              d="M 52 78.5 Q 60 71.5 68 78.5 Q 60 82.5 52 78.5 Z"
              fill={naraColors.orange}
            />
            <Circle cx={57.6} cy={76.6} r={0.8} fill={naraColors.orangeTextOnIvory} />
            <Circle cx={62.4} cy={76.6} r={0.8} fill={naraColors.orangeTextOnIvory} />
          </G>
        );
      case 'happy':
      case 'encouraging':
      default:
        return (
          <G>
            <Path
              d="M 53.5 79 Q 60 88 66.5 79 Z"
              fill={naraColors.orangeTextOnIvory}
            />
            <Path
              d="M 52.5 78.5 Q 60 71.5 67.5 78.5 Q 60 82.5 52.5 78.5 Z"
              fill={naraColors.orange}
            />
            <Circle cx={57.6} cy={76.6} r={0.8} fill={naraColors.orangeTextOnIvory} />
            <Circle cx={62.4} cy={76.6} r={0.8} fill={naraColors.orangeTextOnIvory} />
          </G>
        );
    }
  };

  const renderAccents = () => {
    if (!showAccents) return null;

    switch (mood) {
      case 'excited':
        return (
          <G>
            <Path
              d="M 14 40 L 16 45 L 21 47 L 16 49 L 14 54 L 12 49 L 7 47 L 12 45 Z"
              fill={naraColors.turquoise}
            />
            <Path
              d="M 105 32 L 107 37 L 112 39 L 107 41 L 105 46 L 103 41 L 98 39 L 103 37 Z"
              fill={naraColors.orange}
            />
          </G>
        );
      case 'encouraging':
        return (
          <Path
            d="M 104 34 L 105.8 38.2 L 110 40 L 105.8 41.8 L 104 46 L 102.2 41.8 L 98 40 L 102.2 38.2 Z"
            fill={naraColors.orange}
          />
        );
      case 'curious':
        return (
          <SvgText
            x={101}
            y={42}
            fill={naraColors.orange}
            fontSize={20}
            fontWeight="800"
          >
            ?
          </SvgText>
        );
      case 'surprised':
        return (
          <G>
            <Rect x={102} y={24} width={4.2} height={14} rx={2.1} fill={naraColors.orange} />
            <Circle cx={104.1} cy={43} r={2.3} fill={naraColors.orange} />
          </G>
        );
      case 'thinking':
        return (
          <G>
            <Circle
              cx={99}
              cy={38}
              r={2.2}
              fill={naraColors.turquoiseMist}
              stroke={naraColors.navy}
              strokeWidth={1.1}
            />
            <Circle
              cx={105}
              cy={30}
              r={3.2}
              fill={naraColors.turquoiseMist}
              stroke={naraColors.navy}
              strokeWidth={1.1}
            />
            <Circle
              cx={112}
              cy={20}
              r={4.5}
              fill="#FFFFFF"
              stroke={naraColors.navy}
              strokeWidth={1.2}
            />
          </G>
        );
      case 'concerned':
        return (
          <Path
            d="M 99 56 Q 104 65 104 69 A 5 5 0 1 1 94 69 Q 94 65 99 56 Z"
            fill={naraColors.turquoiseMist}
          />
        );
      default:
        return null;
    }
  };

  return (
    <G>
      {/* 3-Feather Crest */}
      <Path d="M 55 37 Q 41 24 37 14 Q 47 18 58 34 Z" fill={`url(#${crestGradId})`} />
      <Path d="M 65 37 Q 79 24 83 14 Q 73 18 62 34 Z" fill={`url(#${crestGradId})`} />
      <Path d="M 54 37 Q 55 15 60 4 Q 65 15 66 37 Z" fill={`url(#${crestGradId})`} />

      {/* Head Sphere */}
      <Ellipse cx={60} cy={74} rx={45} ry={41} fill={`url(#${headGradId})`} />

      {/* Soft top-left matte highlight */}
      <Ellipse
        cx={43}
        cy={49}
        rx={17}
        ry={9}
        rotation={-18}
        origin="43, 49"
        fill={naraColors.turquoiseMist}
        opacity={0.42}
      />

      {/* Warm Ivory Face Mask */}
      <Path
        d="M 60 49 C 47 46, 25 56, 25 75 C 25 96, 42 108, 60 108 C 78 108, 95 96, 95 75 C 95 56, 73 46, 60 49 Z"
        fill={naraColors.ivory}
      />

      {/* Cheeks */}
      <Ellipse cx={33.5} cy={85.5} rx={6.4} ry={3.5} fill={naraColors.cheekPeach} opacity={0.78} />
      <Ellipse cx={86.5} cy={85.5} rx={6.4} ry={3.5} fill={naraColors.cheekPeach} opacity={0.78} />

      {renderBrows()}
      {renderEyes()}
      {renderBeak()}
      {renderAccents()}
    </G>
  );
}

interface NaraHeadSvgProps {
  size: number;
  mood?: NaraMood;
  showAccents?: boolean;
  animated?: boolean;
}

/**
 * Standalone SVG rendering of NARA's head & crest.
 */
export const NaraHeadSvg = React.memo(function NaraHeadSvg({
  size,
  mood = 'happy',
  showAccents = true,
  animated = false,
}: NaraHeadSvgProps) {
  const uid = useId().replace(/:/g, '');
  const crestGradId = `naraCrest_${uid}`;
  const headGradId = `naraHead_${uid}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 120 124">
      <Defs>
        <NaraHeadDefs crestGradId={crestGradId} headGradId={headGradId} />
      </Defs>
      <NaraHeadGroup
        mood={mood}
        showAccents={showAccents}
        animated={animated}
        crestGradId={crestGradId}
        headGradId={headGradId}
      />
    </Svg>
  );
});
