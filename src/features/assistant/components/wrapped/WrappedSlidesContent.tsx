import React from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import {
  ArrowUpRight,
  Award,
  Clock,
  EyeOff,
  Flame,
  Lock,
  Share2,
  Store,
  Users,
} from 'lucide-react-native';
import { NaraMascot, PrimaryButton } from '@/components';
import type { WondrWrappedData } from '@/services/api/types';
import { colors } from '@/theme';
import { formatIDR, formatPercentage } from '@/utils/formatters';
import { getNaraReactionForScreen } from '../../utils/naraStateMapper';
import { WRAPPED_SLIDE_THEMES, wrappedStyles as styles } from './wrappedTheme';

interface WrappedSlideContentProps {
  index: number;
  data: WondrWrappedData;
  displayName: string;
  partnerFirstName: string;
  hideSensitiveOnShare: boolean;
  onToggleHideSensitive: (value: boolean) => void;
  onShare: () => void;
  onOpenTransactions: () => void;
  onOpenCategoryTransactions: () => void;
  onOpenRekap: () => void;
  onTransferToPartner: () => void;
  onOpenProfile: () => void;
}

export function WrappedSlideContent({
  index,
  data,
  displayName,
  partnerFirstName,
  hideSensitiveOnShare,
  onToggleHideSensitive,
  onShare,
  onOpenTransactions,
  onOpenCategoryTransactions,
  onOpenRekap,
  onTransferToPartner,
  onOpenProfile,
}: WrappedSlideContentProps) {
  const slidePalette = WRAPPED_SLIDE_THEMES[index] ?? WRAPPED_SLIDE_THEMES[0];
  const introReaction = getNaraReactionForScreen('wrapped_banner');
  const celebrateReaction = getNaraReactionForScreen('wrapped_celebrate');

  switch (index) {
    case 0:
      return (
        <View style={styles.slideCenter}>
          <NaraMascot
            variant="full"
            mood={introReaction.mood}
            pose={introReaction.pose}
            size={104}
            backdrop="ivory"
            animated
          />
          <View style={styles.eyebrowPillDark}>
            <NaraMascot variant="head" size={20} backdrop="ivory" />
            <Text style={styles.eyebrowDarkText}>
              WONDR WRAPPED · {data.periodLabel.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.heroHeadline}>
            Halo {displayName}, ini kilas perjalanan finansialmu!
          </Text>
          <Text style={[styles.heroCopy, { color: slidePalette.sub }]}>
            Setiap transaksi punya ritme dan cerita. Yuk intip kebiasaanmu selama{' '}
            {data.periodLabel} bersama Sahabat Wondr.
          </Text>

          <View style={styles.statGridRow}>
            <View style={styles.glassStatCard}>
              <Text style={[styles.glassStatNum, { color: slidePalette.accent }]}>
                {data.activeDaysCount}
              </Text>
              <Text style={styles.glassStatLabel}>Hari Aktif</Text>
            </View>
            <View style={styles.glassStatCard}>
              <Text style={[styles.glassStatNum, { color: slidePalette.accent }]}>
                {data.totalTransactionsCount}
              </Text>
              <Text style={styles.glassStatLabel}>Transaksi Berhasil</Text>
            </View>
          </View>

          <Pressable
            onPress={onOpenTransactions}
            style={({ pressed }) => [styles.slideCtaBtn, pressed && styles.pressed]}
          >
            <Text style={styles.slideCtaText}>Lihat Semua Bukti Transaksi</Text>
            <ArrowUpRight size={16} color={colors.textPrimary} />
          </Pressable>
        </View>
      );

    case 1:
      return (
        <View style={styles.slideCenter}>
          <View style={[styles.iconCircle, { backgroundColor: colors.tileOrange }]}>
            <Store size={30} color={colors.brandOrangeDark} />
          </View>
          <Text style={[styles.kicker, { color: slidePalette.accent }]}>OBSESI #1 BULAN INI</Text>
          <Text style={styles.slideTitle}>{data.topCategory.name}</Text>
          <Text style={[styles.bigPct, { color: slidePalette.accent }]}>
            {formatPercentage(data.topCategory.sharePct)}
          </Text>
          <Text style={[styles.slideDesc, { color: slidePalette.sub }]}>
            dari pengeluaranmu tercatat di kategori ini ({data.topCategory.transactionCount}{' '}
            transaksi · {formatIDR(data.topCategory.totalAmount)}).
          </Text>

          <View style={styles.glassHighlightCard}>
            <Text style={[styles.glassEyebrow, { color: slidePalette.accent }]}>
              MERCHANT FAVORIT
            </Text>
            <Text style={styles.glassTitle}>{data.topMerchant.name}</Text>
            <Text style={[styles.glassSub, { color: slidePalette.sub }]}>
              {data.topMerchant.visitCount}× transaksi · Total {formatIDR(data.topMerchant.totalAmount)}
            </Text>
          </View>

          <Pressable
            onPress={onOpenCategoryTransactions}
            style={({ pressed }) => [styles.slideCtaBtn, pressed && styles.pressed]}
          >
            <Text style={styles.slideCtaText}>Lihat Mutasi {data.topCategory.name}</Text>
            <ArrowUpRight size={16} color={colors.textPrimary} />
          </Pressable>
        </View>
      );

    case 2:
      return (
        <View style={styles.slideCenter}>
          <View style={[styles.iconCircle, { backgroundColor: colors.tileMint }]}>
            <Clock size={30} color={colors.brandTealPressed} />
          </View>
          <Text style={[styles.kicker, { color: slidePalette.accent }]}>KEBIASAAN WAKTU UNIK</Text>
          <Text style={styles.slideTitle}>{data.peakHourPattern.headline}</Text>
          <Text style={[styles.bigPct, { color: slidePalette.accent }]}>
            {data.peakHourPattern.sharePct}%
          </Text>
          <View style={styles.windowBadge}>
            <Text style={styles.windowBadgeText}>{data.peakHourPattern.windowLabel}</Text>
          </View>
          <Text style={[styles.slideDesc, { color: slidePalette.sub }]}>
            {data.peakHourPattern.insightCopy}
          </Text>

          <Pressable
            onPress={onOpenRekap}
            style={({ pressed }) => [styles.slideCtaBtn, pressed && styles.pressed]}
          >
            <Text style={styles.slideCtaText}>Buka Rekap Keuanganmu</Text>
            <ArrowUpRight size={16} color={colors.textPrimary} />
          </Pressable>
        </View>
      );

    case 3:
      return (
        <View style={styles.slideCenter}>
          <View style={[styles.iconCircle, { backgroundColor: colors.tileLavender }]}>
            <Users size={30} color={colors.brandPurple} />
          </View>
          <Text style={[styles.kicker, { color: colors.tileLavender }]}>
            PARTNER TRANSAKSI SETIA
          </Text>
          <Text style={styles.slideTitle}>{data.topPartner.name}</Text>
          <Text style={[styles.slideDesc, { color: slidePalette.sub }]}>
            {data.topPartner.bankName} · {data.topPartner.interactionCount}× transfer (
            {formatIDR(data.topPartner.totalAmount)})
          </Text>

          <View style={styles.glassHighlightCard}>
            <Text style={[styles.glassSub, { color: slidePalette.sub }]}>
              Cocok banget buat pakai fitur Transfer Cepat atau Split Bill lewat Sahabat Wondr!
            </Text>
          </View>

          <Pressable
            onPress={onTransferToPartner}
            style={({ pressed }) => [styles.slideCtaBtn, pressed && styles.pressed]}
          >
            <Text style={styles.slideCtaText}>
              Transfer ke {partnerFirstName} via Sahabat
            </Text>
            <ArrowUpRight size={16} color={colors.textPrimary} />
          </Pressable>
        </View>
      );

    case 4:
      return (
        <View style={styles.slideCenter}>
          <View style={[styles.iconCircle, { backgroundColor: colors.brandLime }]}>
            <Award size={30} color={colors.textPrimary} />
          </View>
          <Text style={[styles.kicker, { color: slidePalette.accent }]}>
            PENCAPAIAN RPG & HEMAT
          </Text>
          <Text style={styles.slideTitle}>
            Lv.{data.rpgSummary.level} · {data.rpgSummary.financialClassTitle}
          </Text>
          <Text style={[styles.slideDesc, { color: slidePalette.sub }]}>
            {data.rpgSummary.financialClassDescription}
          </Text>

          <View style={styles.statGridRow}>
            <View style={styles.glassStatCard}>
              <Flame size={20} color={colors.brandLime} />
              <Text style={styles.glassStatNumSmall}>
                {data.rpgSummary.unlockedBadgesCount}/{data.rpgSummary.totalBadgesCount}
              </Text>
              <Text style={styles.glassStatLabel}>Badge Terbuka</Text>
            </View>
            <View style={styles.glassStatCard}>
              <NaraMascot variant="head" size={26} backdrop="ivory" />
              <Text style={styles.glassStatNumSmall}>
                {formatIDR(data.rpgSummary.totalVoucherSaved)}
              </Text>
              <Text style={styles.glassStatLabel}>Hemat Voucher</Text>
            </View>
          </View>

          <Pressable
            onPress={onOpenProfile}
            style={({ pressed }) => [styles.slideCtaBtn, pressed && styles.pressed]}
          >
            <Text style={styles.slideCtaText}>Lihat Profil RPG & Badge</Text>
            <ArrowUpRight size={16} color={colors.textPrimary} />
          </Pressable>
        </View>
      );

    case 5:
    default:
      return (
        <View style={styles.slideCenter}>
          <NaraMascot
            variant="full"
            mood={celebrateReaction.mood}
            pose={celebrateReaction.pose}
            size={96}
            backdrop="ivory"
            animated
          />
          <View style={styles.posterCard}>
            <View style={styles.posterTop}>
              <Text style={styles.posterBrand}>wondr Wrapped</Text>
              <View style={styles.posterPeriodPill}>
                <Text style={styles.posterPeriodText}>{data.periodLabel}</Text>
              </View>
            </View>

            <Text style={styles.posterClass}>{data.rpgSummary.financialClassTitle}</Text>
            <Text style={styles.posterTagline}>
              Lv.{data.rpgSummary.level} · {data.rpgSummary.unlockedBadgesCount} Badge ·{' '}
              {data.totalTransactionsCount} Transaksi
            </Text>

            <View style={styles.posterDivider} />

            <View style={styles.posterRow}>
              <Text style={styles.posterKey}>Kategori #1</Text>
              <Text style={styles.posterVal}>
                {data.topCategory.name} ({formatPercentage(data.topCategory.sharePct)})
              </Text>
            </View>

            <View style={styles.posterRow}>
              <Text style={styles.posterKey}>Jam Andalan</Text>
              <Text style={styles.posterVal}>{data.peakHourPattern.windowLabel}</Text>
            </View>

            <View style={styles.posterRow}>
              <Text style={styles.posterKey}>Total Nominal</Text>
              <Text style={styles.posterVal}>
                {hideSensitiveOnShare
                  ? 'Rp******** (Disembunyikan)'
                  : formatIDR(data.topCategory.totalAmount)}
              </Text>
            </View>

            <View style={styles.posterRow}>
              <Text style={styles.posterKey}>Partner Teratas</Text>
              <Text style={styles.posterVal}>
                {hideSensitiveOnShare ? 'Disembunyikan' : data.topPartner.name}
              </Text>
            </View>
          </View>

          <View style={styles.privacyCard}>
            <View style={styles.privacyLeft}>
              {hideSensitiveOnShare ? (
                <EyeOff size={18} color={colors.brandTeal} />
              ) : (
                <Lock size={18} color={colors.warningAmber} />
              )}
              <View style={styles.privacyTextWrap}>
                <Text style={styles.privacyTitle}>
                  Sembunyikan Nominal & Nama Partner
                </Text>
                <Text style={styles.privacySub}>
                  Aktif otomatis agar aman saat dibagikan ke media sosial (UU PDP)
                </Text>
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
            label="Bagikan wondr Wrapped"
            leftIcon={<Share2 size={18} color={colors.textPrimary} />}
            onPress={onShare}
            style={styles.shareCta}
          />
        </View>
      );
  }
}
