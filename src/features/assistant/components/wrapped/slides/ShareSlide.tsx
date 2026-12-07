import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { EyeOff, Lock, Share2 } from 'lucide-react-native';
import { PrimaryButton } from '@/components';
import { colors, radius, spacing } from '@/theme';
import { formatIDR, formatPercentage } from '@/utils/formatters';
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
  return (
    <View style={wrappedLayout.column}>
      <QuestionText text="Wrapped-mu siap dibagikan!" beat={beat} color={theme.accent} />

      <RevealBlock show={beat >= 1} style={wrappedLayout.answerBlock}>
        <View style={styles.poster}>
          <View style={styles.posterTop}>
            <Text style={styles.posterBrand}>wondr Wrapped</Text>
            <View style={[styles.periodPill, { backgroundColor: colors.brandLime }]}>
              <Text style={styles.periodText}>{data.periodLabel}</Text>
            </View>
          </View>
          <Text style={styles.posterClass}>{data.rpgSummary.financialClassTitle}</Text>
          <Text style={styles.posterTagline}>
            Lv.{data.rpgSummary.level} · {data.rpgSummary.unlockedBadgesCount} Badge ·{' '}
            {data.totalTransactionsCount} Transaksi
          </Text>
          <View style={styles.divider} />
          <PosterRow
            k="Kategori #1"
            v={`${data.topCategory.name} (${formatPercentage(data.topCategory.sharePct)})`}
          />
          <PosterRow k="Jam Andalan" v={data.peakHourPattern.windowLabel} />
          <PosterRow
            k="Total Nominal"
            v={hideSensitiveOnShare ? 'Rp******** (Disembunyikan)' : formatIDR(data.topCategory.totalAmount)}
          />
          <PosterRow
            k="Partner Teratas"
            v={hideSensitiveOnShare ? 'Disembunyikan' : data.topPartner.name}
          />
        </View>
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
              <Text style={styles.privacyTitle}>Sembunyikan Nominal & Nama Partner</Text>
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

function PosterRow({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.posterRow}>
      <Text style={styles.posterKey}>{k}</Text>
      <Text style={styles.posterVal}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  poster: {
    width: '100%',
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: colors.bgPrimary,
    gap: spacing.sm,
  },
  posterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  posterBrand: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.brandOrangeBright,
  },
  periodPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  periodText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  posterClass: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  posterTagline: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
  },
  posterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  posterKey: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  posterVal: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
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
