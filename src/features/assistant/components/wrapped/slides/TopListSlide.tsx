import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { buildTopList } from '../../../utils/wrappedPresentation';
import { QuestionText, RevealBlock } from '../primitives';
import { WRAPPED_TEXT_SUB, wrappedLayout, wrappedText } from '../wrappedTheme';
import type { WrappedSlideProps } from './types';

export function TopListSlide({ data, beat, theme }: WrappedSlideProps) {
  const items = useMemo(() => buildTopList(data), [data]);

  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Top kamu bulan ini" beat={beat} color={theme.accent} />
      <View style={styles.list}>
        {items.map((item, idx) => (
          <RevealBlock key={item.rank} show={beat >= 1} delayMs={idx * 200}>
            <View style={[styles.row, { borderTopColor: theme.accent }]}>
              <Text style={[styles.rank, { color: theme.accent }]}>{item.rank}</Text>
              <View style={styles.rowText}>
                <Text style={styles.type}>{item.typeLabel.toUpperCase()}</Text>
                <Text style={styles.label} numberOfLines={1}>
                  {item.label}
                </Text>
                <Text style={styles.detail}>{item.detail}</Text>
              </View>
            </View>
          </RevealBlock>
        ))}
      </View>
      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <Text style={wrappedText.body}>Semua angka dihitung langsung dari transaksimu.</Text>
      </RevealBlock>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
  },
  rank: {
    fontSize: 36,
    fontWeight: '900',
    width: 36,
    textAlign: 'center',
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  type: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: WRAPPED_TEXT_SUB,
  },
  label: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: colors.bgPrimary,
  },
  detail: {
    fontSize: 12,
    color: WRAPPED_TEXT_SUB,
  },
});
