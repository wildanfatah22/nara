import React, { useEffect, useId } from 'react';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { naraColors } from '@/theme';
import { NaraHeadDefs, NaraHeadGroup } from './NaraHeadSvg';
import type { NaraMood, NaraPose, NaraProp } from './naraTypes';

const AnimatedG = Animated.createAnimatedComponent(G);

interface NaraFullBodySvgProps {
  size: number;
  mood?: NaraMood;
  pose?: NaraPose;
  prop?: NaraProp;
  animated?: boolean;
}

/**
 * Full-body vector rendering of NARA (44% head share, lyre tail, scarf, satchel, batik wing bands).
 * Coordinate space: 220 x 240.
 */
export const NaraFullBodySvg = React.memo(function NaraFullBodySvg({
  size,
  mood = 'happy',
  pose = 'standing',
  prop = 'none',
  animated = false,
}: NaraFullBodySvgProps) {
  const uid = useId().replace(/:/g, '');
  const crestGradId = `naraFullCrest_${uid}`;
  const headGradId = `naraFullHead_${uid}`;
  const wingGradId = `naraFullWing_${uid}`;

  const isLifted = pose === 'flying' || pose === 'celebrating';
  const bodyShiftY = isLifted ? -6 : 0;

  // Shoulder-pivot rotation angles (Page 6: rotate from shoulder only, never stretch)
  const wingAngles: Record<NaraPose, { left: number; right: number }> = {
    standing: { left: 8, right: -8 },
    walking: { left: 22, right: 10 },
    waving: { left: 8, right: -112 },
    flying: { left: 66, right: -66 },
    pointing: { left: 8, right: -82 },
    celebrating: { left: 108, right: -108 },
    holding: { left: -24, right: 24 },
    explaining: { left: 8, right: -58 },
  };

  const { left: leftWingRot, right: rightWingRot } = wingAngles[pose];
  const waveOffset = useSharedValue(0);

  useEffect(() => {
    if (!animated || pose !== 'waving') {
      waveOffset.value = 0;
      return;
    }

    waveOffset.value = withRepeat(
      withSequence(
        withTiming(-10, { duration: 480, easing: Easing.inOut(Easing.sin) }),
        withTiming(10, { duration: 480, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [animated, pose, waveOffset]);

  const rightWaveAnimatedProps = useAnimatedProps(() => ({
    rotation: rightWingRot + waveOffset.value,
  }));

  const renderWingContent = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const flip = isLeft ? 1 : -1;

    return (
      <G scaleX={flip}>
        {/* Main scalloped wing */}
        <Path
          d="M 4 -6 C -14 2, -25 28, -22 52 L -14 46 L -8 55 L 0 47 L 8 54 C 15 34, 15 10, 4 -6 Z"
          fill={`url(#${wingGradId})`}
        />
        {/* Inner feather ribs */}
        <Path
          d="M -6 10 Q -12 28 -11 43 M 1 8 Q -3 27 -2 44"
          stroke={naraColors.turquoiseMist}
          strokeWidth={1.1}
          opacity={0.45}
          fill="none"
        />
        {/* Batik-inspired orange wing band */}
        <Path
          d="M -18 22 Q -4 28 11 21"
          stroke={naraColors.orange}
          strokeWidth={3.2}
          strokeLinecap="round"
          fill="none"
        />
        {/* Three ivory batik dots */}
        <Circle cx={-12} cy={31} r={1.8} fill={naraColors.ivory} />
        <Circle cx={-4} cy={33.5} r={2.2} fill={naraColors.ivory} />
        <Circle cx={4} cy={31} r={1.8} fill={naraColors.ivory} />
      </G>
    );
  };

  const renderWing = (side: 'left' | 'right', rotation: number) => {
    const isLeft = side === 'left';
    const shoulderX = isLeft ? 68 : 152;
    const shoulderY = 128;

    if (!isLeft && pose === 'waving' && animated) {
      return (
        <AnimatedG
          x={shoulderX}
          y={shoulderY}
          animatedProps={rightWaveAnimatedProps}
        >
          {renderWingContent(side)}
        </AnimatedG>
      );
    }

    return (
      <G transform={`translate(${shoulderX}, ${shoulderY}) rotate(${rotation})`}>
        {renderWingContent(side)}
      </G>
    );
  };

  const renderPoseAccents = () => {
    if (pose === 'waving') {
      return (
        <G stroke={naraColors.orange} strokeWidth={2.4} strokeLinecap="round" fill="none">
          <Path d="M 190 92 Q 197 100 192 110" />
          <Path d="M 198 89 Q 206 100 200 114" />
        </G>
      );
    }

    if (pose === 'flying') {
      return (
        <G stroke={naraColors.turquoiseMist} strokeWidth={2.4} strokeLinecap="round">
          <Line x1={14} y1={168} x2={34} y2={168} />
          <Line x1={18} y1={178} x2={32} y2={178} />
          <Line x1={186} y1={168} x2={206} y2={168} />
          <Line x1={188} y1={178} x2={202} y2={178} />
        </G>
      );
    }

    if (pose === 'celebrating') {
      return (
        <G>
          <Circle cx={30} cy={52} r={3.5} fill={naraColors.orange} />
          <Circle cx={190} cy={56} r={3.5} fill={naraColors.turquoise} />
          <Rect x={24} y={84} width={6} height={6} rx={1.5} fill={naraColors.navy} rotation={25} origin="27, 87" />
          <Rect x={190} y={86} width={6} height={6} rx={1.5} fill={naraColors.orange} rotation={-20} origin="193, 89" />
        </G>
      );
    }

    return null;
  };

  const renderProp = () => {
    const activeProp: NaraProp =
      prop !== 'none'
        ? prop
        : pose === 'explaining'
          ? 'chart'
          : pose === 'holding'
            ? 'coin'
            : 'none';

    if (activeProp === 'coin') {
      return (
        <G transform="translate(96, 152)">
          <Circle cx={14} cy={14} r={13} fill={naraColors.orange} stroke={naraColors.ivory} strokeWidth={2} />
          <Circle cx={14} cy={14} r={8} fill="none" stroke={naraColors.ivory} strokeWidth={1.4} opacity={0.85} />
          <Rect x={12.2} y={8.5} width={3.6} height={11} rx={1.5} fill={naraColors.ivory} />
        </G>
      );
    }

    if (activeProp === 'card') {
      return (
        <G transform="translate(92, 154)">
          <Rect x={0} y={0} width={36} height={24} rx={5} fill={naraColors.navy} stroke={naraColors.ivory} strokeWidth={1.6} />
          <Rect x={5} y={6} width={9} height={6} rx={1.5} fill={naraColors.orange} />
          <Line x1={5} y1={17} x2={26} y2={17} stroke={naraColors.turquoiseMist} strokeWidth={2} strokeLinecap="round" />
        </G>
      );
    }

    if (activeProp === 'chart') {
      return (
        <G transform="translate(174, 136)">
          <Rect x={0} y={0} width={36} height={32} rx={7} fill="#FFFFFF" stroke={naraColors.navy} strokeWidth={2} />
          <Rect x={7} y={17} width={5} height={9} rx={1.5} fill={naraColors.turquoise} />
          <Rect x={15.5} y={12} width={5} height={14} rx={1.5} fill={naraColors.navy} />
          <Rect x={24} y={7} width={5} height={19} rx={1.5} fill={naraColors.orange} />
        </G>
      );
    }

    if (activeProp === 'shield') {
      return (
        <G transform="translate(175, 138)">
          <Path
            d="M 16 0 L 31 6 V 16 C 31 24 24 30 16 33 C 8 30 1 24 1 16 V 6 Z"
            fill={naraColors.navy}
            stroke={naraColors.ivory}
            strokeWidth={2}
          />
          <Path
            d="M 10 16 L 14.5 20.5 L 22.5 12"
            stroke={naraColors.turquoise}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      );
    }

    return null;
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 220 240">
      <Defs>
        <NaraHeadDefs crestGradId={crestGradId} headGradId={headGradId} />
        <LinearGradient id={wingGradId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={naraColors.turquoise} />
          <Stop offset="100%" stopColor={naraColors.turquoiseDeep} />
        </LinearGradient>
      </Defs>

      {/* Ground Shadow */}
      <Ellipse
        cx={110}
        cy={216}
        rx={isLifted ? 32 : 46}
        ry={isLifted ? 5 : 7}
        fill={naraColors.shadow}
      />

      <G transform={`translate(0, ${bodyShiftY})`}>
        {/* Bottom 3-Feather Tail Fan */}
        <Path d="M 96 196 L 82 224 L 103 206 Z" fill={naraColors.turquoise} />
        <Path d="M 124 196 L 138 224 L 117 206 Z" fill={naraColors.turquoise} />
        <Path d="M 103 196 L 110 234 L 117 196 Z" fill={naraColors.turquoiseDeep} />
        <Line x1={110} y1={198} x2={110} y2={231} stroke={naraColors.orange} strokeWidth={1.6} />

        {/* Two Lyre-Shaped Tail Streamers + Eye-Spot Paddles */}
        <Path
          d="M 86 194 C 52 208, 22 198, 20 166"
          stroke={naraColors.navy}
          strokeWidth={4.2}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M 134 194 C 168 208, 198 198, 200 166"
          stroke={naraColors.navy}
          strokeWidth={4.2}
          strokeLinecap="round"
          fill="none"
        />
        {/* Left paddle */}
        <G transform="translate(20, 162) rotate(-12)">
          <Ellipse cx={0} cy={0} rx={8.5} ry={12} fill={naraColors.orange} />
          <Ellipse cx={0} cy={0} rx={4.5} ry={6.8} fill={naraColors.turquoise} />
          <Ellipse cx={0} cy={0} rx={2.1} ry={3.4} fill={naraColors.navy} />
        </G>
        {/* Right paddle */}
        <G transform="translate(200, 162) rotate(12)">
          <Ellipse cx={0} cy={0} rx={8.5} ry={12} fill={naraColors.orange} />
          <Ellipse cx={0} cy={0} rx={4.5} ry={6.8} fill={naraColors.turquoise} />
          <Ellipse cx={0} cy={0} rx={2.1} ry={3.4} fill={naraColors.navy} />
        </G>

        {/* Torso */}
        <Ellipse cx={110} cy={156} rx={45} ry={48} fill={naraColors.turquoise} />

        {/* Warm Ivory Belly */}
        <Ellipse cx={110} cy={164} rx={28} ry={35} fill={naraColors.ivory} />
        {/* Subtle Belly Feather Arcs */}
        <G stroke={naraColors.ivorySand} strokeWidth={2} strokeLinecap="round" fill="none">
          <Path d="M 97 147 Q 103 152 109 147" />
          <Path d="M 111 147 Q 117 152 123 147" />
          <Path d="M 92 162 Q 99 167 106 162" />
          <Path d="M 114 162 Q 121 167 128 162" />
          <Path d="M 103 176 Q 110 181 117 176" />
        </G>

        {/* Left & Right Wings (behind satchel strap on torso) */}
        {renderWing('left', leftWingRot)}
        {renderWing('right', rightWingRot)}

        {/* Explorer Scarf */}
        <Path
          d="M 73 114 Q 110 132 147 114 L 143 128 Q 110 144 77 128 Z"
          fill={naraColors.orange}
        />
        {/* Scarf Knot Tail (viewer right) */}
        <Path
          d="M 126 128 L 140 125 L 138 148 L 125 142 Z"
          fill={naraColors.orangeDeep}
        />
        <Circle cx={132} cy={136} r={1.8} fill={naraColors.ivory} />
        {/* Three Ivory Scarf Dots */}
        <Circle cx={94} cy={126} r={2} fill={naraColors.ivory} />
        <Circle cx={110} cy={129} r={2.2} fill={naraColors.ivory} />
        <Circle cx={125} cy={126} r={2} fill={naraColors.ivory} />

        {/* Diagonal Satchel Strap (left shoulder to NARA's left hip) */}
        <Line
          x1={75}
          y1={122}
          x2={145}
          y2={182}
          stroke={naraColors.navy}
          strokeWidth={7.5}
          strokeLinecap="round"
        />
        <Line
          x1={77}
          y1={124}
          x2={143}
          y2={180}
          stroke={naraColors.orange}
          strokeWidth={1.6}
          strokeDasharray="3,4"
          strokeLinecap="round"
        />

        {/* Satchel Pouch on NARA's Left Hip */}
        <G transform="translate(133, 174) rotate(-8)">
          <Rect x={0} y={0} width={28} height={22} rx={7} fill={naraColors.navy} />
          <Path
            d="M 0 6 Q 14 14 28 6 V 2 Q 28 0 24 0 H 4 Q 0 0 0 2 Z"
            fill="#1B3A7A"
          />
          <Circle cx={14} cy={11} r={3.2} fill={naraColors.orange} />
          <Circle cx={14} cy={11} r={1.2} fill={naraColors.ivory} />
        </G>

        {/* Feet */}
        <G transform={pose === 'walking' ? 'translate(0, -3)' : undefined}>
          <Rect x={89} y={193} width={6} height={11} rx={3} fill={naraColors.orange} />
          <Ellipse cx={91} cy={205} rx={12} ry={5.5} fill={naraColors.orange} />
        </G>
        <G transform={pose === 'walking' ? 'translate(0, 2)' : undefined}>
          <Rect x={125} y={193} width={6} height={11} rx={3} fill={naraColors.orange} />
          <Ellipse cx={129} cy={205} rx={12} ry={5.5} fill={naraColors.orange} />
        </G>

        {/* Head & Crest (44% of total height) */}
        <G transform="translate(50, 4)">
          <NaraHeadGroup
            mood={mood}
            showAccents
            animated={animated}
            crestGradId={crestGradId}
            headGradId={headGradId}
          />
        </G>

        {renderProp()}
        {renderPoseAccents()}
      </G>
    </Svg>
  );
});
