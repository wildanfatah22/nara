import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { EyeOff, Lock, Share2 } from 'lucide-react-native';
import { PrimaryButton, SettingToggleRow } from '@/components';
import { colors, radius, spacing } from '@/theme';
import { buildShareCardContent } from '../../../utils/wrappedPresentation';
import { WrappedSummaryPoster } from '../share/WrappedSummaryPoster';
import { QuestionText, RevealBlock } from '../primitives';
import { wrappedLayout } from '../wrappedTheme';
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

  const privacyIcon = hideSensitiveOnShare ? (
    <EyeOff size={18} color={colors.brandTeal} />
  ) : (
    <Lock size={18} color={colors.warningAmber} />
  );

  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Wrapped-mu siap dibagikan!" beat={beat} color={theme.accent} />

      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <WrappedSummaryPoster content={summary} periodLabel={data.periodLabel} />
      </RevealBlock>

      <RevealBlock show={beat >= 2} style={wrappedLayout.answerBlock}>
        <SettingToggleRow
          icon={privacyIcon}
          title="Sembunyikan nominal & nama"
          subtitle="Aktif otomatis agar aman saat dibagikan (UU PDP)"
          value={hideSensitiveOnShare}
          onValueChange={onToggleHideSensitive}
          tone="dark"
          size="compact"
          activeTrackColor={colors.brandTealPressed}
          style={styles.privacyCard}
        />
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
  shareBtn: {
    width: '100%',
  },
});
