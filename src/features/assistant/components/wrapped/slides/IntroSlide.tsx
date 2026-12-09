import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NaraMascot } from '@/components';
import { colors, radius, spacing } from '@/theme';
import { getNaraReactionForScreen } from '../../../utils/naraStateMapper';
import { QuestionText, RevealBlock } from '../primitives';
import { wrappedLayout, wrappedText } from '../wrappedTheme';
import type { WrappedSlideProps } from './types';

export function IntroSlide({
  data,
  beat,
  theme,
  displayName,
}: WrappedSlideProps & { displayName: string }) {
  const reaction = getNaraReactionForScreen('wrapped_banner');

  return (
    <View style={wrappedLayout.column}>
      <NaraMascot
        variant="full"
        mood={reaction.mood}
        pose={reaction.pose}
        size={112}
        backdrop="ivory"
        animated
      />
      <QuestionText text={`Siap-siap, ${displayName}!`} beat={beat} color={theme.accent} />
      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <View style={[styles.pill, { backgroundColor: theme.accent }]}>
          <Text style={styles.pillText}>WONDR WRAPPED · {data.periodLabel.toUpperCase()}</Text>
        </View>
      </RevealBlock>
      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <Text style={wrappedText.body}>
          Setiap transaksi punya ritme dan cerita. Yuk intip kebiasaan finansialmu bersama
          Sahabat Wondr.
        </Text>
      </RevealBlock>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
    color: colors.textPrimary,
  },
});
