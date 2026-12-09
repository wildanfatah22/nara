import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { CountUpNumber, QuestionText, RevealBlock, WrappedCtaButton } from '../primitives';
import { wrappedLayout, wrappedText } from '../wrappedTheme';
import type { WrappedSlideProps } from './types';

export function PeakSlide({
  data,
  beat,
  theme,
  onOpenRekap,
}: WrappedSlideProps & { onOpenRekap: () => void }) {
  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Kapan kamu paling aktif bertransaksi?" beat={beat} color={theme.accent} />
      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <Text style={wrappedText.label}>{data.peakHourPattern.headline}</Text>
        <CountUpNumber
          value={data.peakHourPattern.sharePct}
          active={beat >= 1}
          color={theme.accent}
          decimals={Number.isInteger(data.peakHourPattern.sharePct) ? 0 : 1}
          suffix="%"
        />
        <View style={styles.windowPill}>
          <Text style={styles.windowText}>{data.peakHourPattern.windowLabel}</Text>
        </View>
      </RevealBlock>
      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <Text style={wrappedText.body}>{data.peakHourPattern.insightCopy}</Text>
        <WrappedCtaButton label="Buka Rekap Keuanganmu" onPress={onOpenRekap} accent={theme.accent} />
      </RevealBlock>
    </View>
  );
}

const styles = StyleSheet.create({
  windowPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  windowText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.bgPrimary,
  },
});
