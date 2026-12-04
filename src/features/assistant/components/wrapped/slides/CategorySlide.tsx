import React from 'react';
import { Text, View } from 'react-native';
import { colors } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { CountUpNumber, GlassCard, QuestionText, RevealBlock, WrappedCtaButton } from '../primitives';
import { WRAPPED_TEXT_SUB, wrappedLayout, wrappedText } from '../wrappedTheme';
import type { WrappedSlideProps } from './types';

export function CategorySlide({
  data,
  beat,
  theme,
  onOpenCategoryTransactions,
}: WrappedSlideProps & { onOpenCategoryTransactions: () => void }) {
  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Ke mana uangmu paling sering pergi?" beat={beat} color={theme.accent} />
      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <Text style={wrappedText.title} numberOfLines={2}>
          {data.topCategory.name}
        </Text>
        <CountUpNumber
          value={data.topCategory.sharePct}
          active={beat >= 1}
          color={theme.accent}
          decimals={1}
          suffix="%"
          size="big"
        />
        <Text style={wrappedText.body}>
          dari pengeluaranmu · {data.topCategory.transactionCount} transaksi ·{' '}
          {formatIDR(data.topCategory.totalAmount)}
        </Text>
      </RevealBlock>
      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <GlassCard>
          <Text style={{ fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: theme.accent }}>
            MERCHANT FAVORIT
          </Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.bgPrimary }}>
            {data.topMerchant.name}
          </Text>
          <Text style={{ fontSize: 12, color: WRAPPED_TEXT_SUB }}>
            {data.topMerchant.visitCount}× transaksi · {formatIDR(data.topMerchant.totalAmount)}
          </Text>
        </GlassCard>
        <WrappedCtaButton
          label={`Lihat Mutasi ${data.topCategory.name}`}
          onPress={onOpenCategoryTransactions}
          accent={theme.accent}
        />
      </RevealBlock>
    </View>
  );
}
