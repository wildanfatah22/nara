import React from 'react';
import { Text, View } from 'react-native';
import { Flame } from 'lucide-react-native';
import { NaraMascot } from '@/components';
import { colors } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { CountUpNumber, QuestionText, RevealBlock, WrappedCtaButton } from '../primitives';
import { WRAPPED_TEXT_SUB, wrappedLayout, wrappedText } from '../wrappedTheme';
import type { WrappedSlideProps } from './types';

export function RpgSlide({
  data,
  beat,
  theme,
  onOpenProfile,
}: WrappedSlideProps & { onOpenProfile: () => void }) {
  const { rpgSummary } = data;

  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Sudah di level berapa kamu?" beat={beat} color={theme.accent} />
      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <CountUpNumber value={rpgSummary.level} active={beat >= 1} color={theme.accent} prefix="Lv." />
        <Text style={wrappedText.title} numberOfLines={2}>
          {rpgSummary.financialClassTitle}
        </Text>
      </RevealBlock>
      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <Text style={wrappedText.body}>{rpgSummary.financialClassDescription}</Text>
        <View style={wrappedLayout.statRow}>
          <View style={wrappedLayout.statCard}>
            <Flame size={20} color={theme.accent} />
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.bgPrimary }}>
              {rpgSummary.unlockedBadgesCount}/{rpgSummary.totalBadgesCount}
            </Text>
            <Text style={{ fontSize: 11, color: WRAPPED_TEXT_SUB }}>Badge Terbuka</Text>
          </View>
          <View style={wrappedLayout.statCard}>
            <NaraMascot variant="head" size={26} backdrop="ivory" />
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.bgPrimary }}>
              {formatIDR(rpgSummary.totalVoucherSaved)}
            </Text>
            <Text style={{ fontSize: 11, color: WRAPPED_TEXT_SUB }}>Hemat Voucher</Text>
          </View>
        </View>
        <WrappedCtaButton label="Lihat Profil RPG & Badge" onPress={onOpenProfile} accent={theme.accent} />
      </RevealBlock>
    </View>
  );
}
