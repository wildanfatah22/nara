import React, { useMemo } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { EyeOff, Lock, Share2 } from 'lucide-react-native';
import { PrimaryButton } from '@/components';
import { colors, radius, spacing } from '@/theme';
import { buildShareCardContent } from '../../../utils/wrappedPresentation';
import { WrappedSummaryPoster } from '../share/WrappedSummaryPoster';
import { QuestionText, RevealBlock } from '../primitives';
import { WRAPPED_TEXT_SUB, wrappedLayout } from '../wrappedTheme';
import type { WrappedSlideProps } from './types';

interface ShareSlideProps extends WrappedSlideProps {
  hideSensitiveOnShare: boolean;
  onToggleHideSensitive: (value: boolean) => void;
  onShare: () => void;
}

export function ShareSlide({
  data,
  beat,
  theme,
  hideSensitiveOnShare,
  onToggleHideSensitive,
  onShare,
}: ShareSlideProps) {
  const summary = useMemo(
    () => buildShareCardContent('share', data, hideSensitiveOnShare),
    [data, hideSensitiveOnShare]
  );

  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Wrapped-mu siap dibagikan!" beat={beat} color={theme.accent} />

      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <WrappedSummaryPoster content={summary} periodLabel={data.periodLabel} />
      </RevealBlock>

      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <View style={styles.privacyCard}>
          <View style={styles.privacyLeft}>
            {hideSensitiveOnShare ? (
              <EyeOff size={18} color={colors.brandTeal} />
            ) : (
              <Lock size={18} color={colors.warningAmber} />
            )}
            <View style={styles.privacyTextWrap}>
              <Text style={styles.privacyTitle}>Sembunyikan nominal & nama</Text>
              <Text style={styles.privacySub}>Aktif otomatis agar aman saat dibagikan (UU PDP)</Text>
            </View>
          </View>
          <Switch
            value={hideSensitiveOnShare}
            onValueChange={onToggleHideSensitive}
            trackColor={{ false: '#4B5563', true: colors.brandTealPressed }}
            thumbColor={colors.bgPrimary}
          />
        </View>
        <PrimaryButton
          label="Bagikan ke Story / Unduh"
          leftIcon={<Share2 size={18} color={colors.textPrimary} />}
          onPress={onShare}
          style={styles.shareBtn}
        />
      </RevealBlock>
    </View>
  );
}

const styles = StyleSheet.create({
  privacyCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  privacyLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  privacyTextWrap: {
    flex: 1,
    gap: 2,
  },
  privacyTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.bgPrimary,
  },
  privacySub: {
    fontSize: 10,
    color: WRAPPED_TEXT_SUB,
  },
  shareBtn: {
    width: '100%',
  },
});
