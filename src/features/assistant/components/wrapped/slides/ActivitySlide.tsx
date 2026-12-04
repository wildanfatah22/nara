import React from 'react';
import { Text, View } from 'react-native';
import { getActivityReaction } from '../../../utils/wrappedPresentation';
import { CountUpNumber, QuestionText, RevealBlock, WrappedCtaButton } from '../primitives';
import { wrappedLayout, wrappedText } from '../wrappedTheme';
import type { WrappedSlideProps } from './types';

export function ActivitySlide({
  data,
  beat,
  theme,
  onOpenTransactions,
}: WrappedSlideProps & { onOpenTransactions: () => void }) {
  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Seberapa aktif kamu bulan ini?" beat={beat} color={theme.accent} />
      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <Text style={[wrappedText.reaction, { color: theme.accent }]}>
          {getActivityReaction(data.totalTransactionsCount)}
        </Text>
        <CountUpNumber
          value={data.totalTransactionsCount}
          active={beat >= 1}
          color={theme.accent}
        />
        <Text style={wrappedText.label}>transaksi berhasil</Text>
      </RevealBlock>
      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <Text style={wrappedText.body}>
          tersebar di {data.activeDaysCount} hari aktif selama {data.periodLabel}.
        </Text>
        <WrappedCtaButton
          label="Lihat Semua Bukti Transaksi"
          onPress={onOpenTransactions}
          accent={theme.accent}
        />
      </RevealBlock>
    </View>
  );
}
