import React from 'react';
import { Text, View } from 'react-native';
import { ENV } from '@/config/env';
import { formatIDR } from '@/utils/formatters';
import { resolveAssistantCapabilities } from '../../../utils/assistantCapabilities';
import { CountUpNumber, GlassCard, QuestionText, RevealBlock, WrappedCtaButton } from '../primitives';
import { WRAPPED_TEXT_SUB, wrappedLayout, wrappedText } from '../wrappedTheme';
import type { WrappedSlideProps } from './types';

export function PartnerSlide({
  data,
  beat,
  theme,
  partnerFirstName,
  onTransferToPartner,
}: WrappedSlideProps & { partnerFirstName: string; onTransferToPartner: () => void }) {
  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Siapa partner transaksimu?" beat={beat} color={theme.accent} />
      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <Text style={wrappedText.title} numberOfLines={2}>
          {data.topPartner.name}
        </Text>
        <CountUpNumber
          value={data.topPartner.interactionCount}
          active={beat >= 1}
          color={theme.accent}
          suffix="×"
          size="big"
        />
        <Text style={wrappedText.label}>transfer</Text>
        <Text style={wrappedText.body}>
          {data.topPartner.bankName}, total {formatIDR(data.topPartner.totalAmount)}
        </Text>
      </RevealBlock>
      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <GlassCard>
          <Text style={{ fontSize: 12, lineHeight: 18, textAlign: 'center', color: WRAPPED_TEXT_SUB }}>
            {resolveAssistantCapabilities(ENV.USE_MOCK_API).splitBill
              ? 'Cocok banget buat fitur Transfer Cepat atau Split Bill lewat Sahabat Wondr!'
              : 'Cocok banget buat fitur Transfer Cepat lewat Sahabat Wondr!'}
          </Text>
        </GlassCard>
        <WrappedCtaButton
          label={`Transfer ke ${partnerFirstName} via Sahabat`}
          onPress={onTransferToPartner}
          accent={theme.accent}
        />
      </RevealBlock>
    </View>
  );
}
