import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowUpRight,
  Award,
  Clock,
  EyeOff,
  Flame,
  Lock,
  Pause,
  Play,
  Share2,
  ShieldCheck,
  Store,
  Users,
  X,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { NaraMascot, PrimaryButton, SkeletonShimmer } from '@/components';
import type { WondrWrappedData } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatPercentage } from '@/utils/formatters';
import { usePrivacyVault, useWondrWrapped } from '../hooks/useSahabatWondr';
import { getNaraReactionForScreen } from '../utils/naraStateMapper';

type Props = NativeStackScreenProps<RootStackParamList, 'WondrWrapped'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TOTAL_SLIDES = 6;
const SLIDE_DURATION_MS = 6000;

interface SlidePalette {
  bg: string;
  orbPrimary: string;
  orbSecondary: string;
  ribbon: string;
  watermark: string;
  text: string;
  sub: string;
  accent: string;
  progressBg: string;
}

const SLIDE_THEMES: readonly SlidePalette[] = [
  {
    bg: '#0E171D',
    orbPrimary: 'rgba(113, 212, 197, 0.24)',
    orbSecondary: 'rgba(217, 237, 81, 0.18)',
    ribbon: 'rgba(255, 107, 24, 0.16)',
    watermark: '2026',
    text: '#FFFFFF',
    sub: '#C7D5DE',
    accent: colors.brandLime,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#2A140B',
    orbPrimary: 'rgba(255, 107, 24, 0.34)',
    orbSecondary: 'rgba(245, 183, 49, 0.22)',
    ribbon: 'rgba(255, 225, 198, 0.10)',
    watermark: '#1',
    text: '#FFFFFF',
    sub: '#F3D7C8',
    accent: colors.brandOrange,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#0C2926',
    orbPrimary: 'rgba(113, 212, 197, 0.32)',
    orbSecondary: 'rgba(217, 237, 81, 0.16)',
    ribbon: 'rgba(230, 248, 245, 0.08)',
    watermark: 'WIB',
    text: '#FFFFFF',
    sub: '#BFECE5',
    accent: colors.brandTeal,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#1E1635',
    orbPrimary: 'rgba(143, 124, 232, 0.38)',
    orbSecondary: 'rgba(113, 212, 197, 0.2)',
    ribbon: 'rgba(228, 220, 255, 0.09)',
    watermark: 'DUO',
    text: '#FFFFFF',
    sub: '#D7CEF9',
    accent: colors.brandPurple,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#19260D',
    orbPrimary: 'rgba(217, 237, 81, 0.28)',
    orbSecondary: 'rgba(34, 181, 115, 0.28)',
    ribbon: 'rgba(231, 243, 181, 0.1)',
    watermark: 'RPG',
    text: '#FFFFFF',
    sub: '#D9E8BC',
    accent: colors.brandLime,
    progressBg: 'rgba(255,255,255,0.22)',
  },
  {
    bg: '#141519',
    orbPrimary: 'rgba(113, 212, 197, 0.22)',
    orbSecondary: 'rgba(255, 107, 24, 0.20)',
    ribbon: 'rgba(217, 237, 81, 0.12)',
    watermark: 'wondr',
    text: '#FFFFFF',
    sub: '#D1D5DB',
    accent: colors.brandTeal,
    progressBg: 'rgba(255,255,255,0.22)',
  },
] as const;

const SLIDE_IDS = [0, 1, 2, 3, 4, 5] as const;

export function WondrWrappedScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const markWrappedViewed = useUiStore((s) => s.markWrappedViewed);
  const dismissProfileHint = useUiStore((s) => s.dismissProfileHint);
  const { privacySettings } = usePrivacyVault();
  const { data: wrapped, isLoading, isError } = useWondrWrapped(selectedPeriod);
  const isPrivacyLocked =
    privacySettings?.allowWrappedAnalytics === false || isError;

  useEffect(() => {
    markWrappedViewed();
    dismissProfileHint();
  }, [dismissProfileHint, markWrappedViewed]);

  const [slideIdx, setSlideIdx] = useState(0);
  const [isManualPaused, setIsManualPaused] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  // UU PDP Privacy-First Default: Nominal & detail sensitif disembunyikan saat share
  const [hideSensitiveOnShare, setHideSensitiveOnShare] = useState(true);

  const flatListRef = useRef<FlatList<number>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const progressValRef = useRef(0);
  const currentSlideRef = useRef(0);

  const theme = SLIDE_THEMES[slideIdx] ?? SLIDE_THEMES[0];
  const isAutoAdvancePaused =
    isLoading || !wrapped || isManualPaused || isHolding || slideIdx === TOTAL_SLIDES - 1;

  const scrollToSlide = useCallback((nextIndex: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, nextIndex));
    currentSlideRef.current = clamped;
    progressValRef.current = 0;
    progressAnim.setValue(0);
    setSlideIdx(clamped);
    flatListRef.current?.scrollToIndex({ index: clamped, animated: true });
  }, [progressAnim]);

  const goNext = useCallback(() => {
    if (currentSlideRef.current < TOTAL_SLIDES - 1) {
      scrollToSlide(currentSlideRef.current + 1);
    }
  }, [scrollToSlide]);

  const goPrev = useCallback(() => {
    if (currentSlideRef.current > 0) {
      scrollToSlide(currentSlideRef.current - 1);
    }
  }, [scrollToSlide]);

  // Keep progress listener updated for accurate resume
  useEffect(() => {
    const id = progressAnim.addListener(({ value }) => {
      progressValRef.current = value;
    });
    return () => progressAnim.removeListener(id);
  }, [progressAnim]);

  // Auto-advance timer with instant pause/resume from current progress
  useEffect(() => {
    if (isAutoAdvancePaused) {
      progressAnim.stopAnimation();
      return;
    }

    const remainingMs = Math.max(
      180,
      Math.round((1 - progressValRef.current) * SLIDE_DURATION_MS)
    );
    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: remainingMs,
      easing: Easing.linear,
      useNativeDriver: false,
    });

    anim.start(({ finished }) => {
      if (finished) {
        goNext();
      }
    });

    return () => {
      anim.stop();
    };
  }, [goNext, isAutoAdvancePaused, progressAnim, slideIdx]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextIdx = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
      if (nextIdx !== currentSlideRef.current) {
        currentSlideRef.current = nextIdx;
        progressValRef.current = 0;
        progressAnim.setValue(0);
        setSlideIdx(nextIdx);
      }
      setIsHolding(false);
    },
    [progressAnim]
  );

  const handleShare = async () => {
    if (!wrapped) return;
    const lines = hideSensitiveOnShare
      ? [
          `Kilas Finansial wondr Wrapped — ${wrapped.periodLabel}`,
          `Class RPG: ${wrapped.rpgSummary.financialClassTitle} (Lv.${wrapped.rpgSummary.level})`,
          `Aktivitas: ${wrapped.totalTransactionsCount} transaksi di ${wrapped.activeDaysCount} hari aktif`,
          `Fokus Kategori #1: ${wrapped.topCategory.name} (${formatPercentage(wrapped.topCategory.sharePct)})`,
          `Pola Waktu Andalan: ${wrapped.peakHourPattern.windowLabel}`,
          `Badge Terbuka: ${wrapped.rpgSummary.unlockedBadgesCount}/${wrapped.rpgSummary.totalBadgesCount}`,
          `(Nominal disembunyikan demi privasi)`,
        ]
      : [
          `Kilas Finansial wondr Wrapped — ${wrapped.periodLabel}`,
          `Class RPG: ${wrapped.rpgSummary.financialClassTitle} (Lv.${wrapped.rpgSummary.level})`,
          `Kategori #1: ${wrapped.topCategory.name} (${formatIDR(wrapped.topCategory.totalAmount)})`,
          `Merchant Andalan: ${wrapped.topMerchant.name} (${wrapped.topMerchant.visitCount}x)`,
          `Penghematan Voucher QRIS: ${formatIDR(wrapped.rpgSummary.totalVoucherSaved)}`,
        ];

    await Share.share({ message: lines.join('\n') });
  };

  const partnerFirstName = useMemo(() => {
    const raw = wrapped?.topPartner.name ?? 'Siti';
    return raw.split(' ')[0] ?? raw;
  }, [wrapped?.topPartner.name]);

  const renderSlideContent = (index: number, data: WondrWrappedData) => {
    const slidePalette = SLIDE_THEMES[index] ?? SLIDE_THEMES[0];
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
              Halo {user?.displayName ?? 'Nara'}, ini kilas perjalanan finansialmu!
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
              onPress={() => navigation.navigate('TransactionHistory')}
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
            <Text style={[styles.kicker, { color: slidePalette.accent }]}>
              OBSESI #1 BULAN INI
            </Text>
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
                {data.topMerchant.visitCount}× transaksi · Total{' '}
                {formatIDR(data.topMerchant.totalAmount)}
              </Text>
            </View>

            <Pressable
              onPress={() =>
                navigation.navigate('CategoryTransactions', {
                  categoryCode: data.topCategory.code,
                  categoryName: data.topCategory.name,
                  type: 'EXPENSE',
                  period: data.period,
                })
              }
              style={({ pressed }) => [styles.slideCtaBtn, pressed && styles.pressed]}
            >
              <Text style={styles.slideCtaText}>
                Lihat Mutasi {data.topCategory.name}
              </Text>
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
            <Text style={[styles.kicker, { color: slidePalette.accent }]}>
              KEBIASAAN WAKTU UNIK
            </Text>
            <Text style={styles.slideTitle}>{data.peakHourPattern.headline}</Text>
            <Text style={[styles.bigPct, { color: slidePalette.accent }]}>
              {data.peakHourPattern.sharePct}%
            </Text>
            <View style={styles.windowBadge}>
              <Text style={styles.windowBadgeText}>
                {data.peakHourPattern.windowLabel}
              </Text>
            </View>
            <Text style={[styles.slideDesc, { color: slidePalette.sub }]}>
              {data.peakHourPattern.insightCopy}
            </Text>

            <Pressable
              onPress={() => navigation.navigate('RekapDetail')}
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
              onPress={() =>
                navigation.navigate('SahabatWondr', {
                  initialPrompt: `Transfer ke ${partnerFirstName}`,
                })
              }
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
              onPress={() => navigation.navigate('SahabatProfile')}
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

              <Text style={styles.posterClass}>
                {data.rpgSummary.financialClassTitle}
              </Text>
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
                onValueChange={setHideSensitiveOnShare}
                trackColor={{ false: '#4B5563', true: colors.brandTealPressed }}
                thumbColor={colors.bgPrimary}
              />
            </View>

            <PrimaryButton
              label="Bagikan wondr Wrapped"
              leftIcon={<Share2 size={18} color={colors.textPrimary} />}
              onPress={() => void handleShare()}
              style={styles.shareCta}
            />
          </View>
        );
    }
  };

  const renderAnimatedSlide = ({ item: index }: { item: number }) => {
    const slidePalette = SLIDE_THEMES[index] ?? SLIDE_THEMES[0];
    const inputRange = [
      (index - 1) * SCREEN_WIDTH,
      index * SCREEN_WIDTH,
      (index + 1) * SCREEN_WIDTH,
    ];
    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.9, 1, 0.9],
      extrapolate: 'clamp',
    });
    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0.55, 1, 0.55],
      extrapolate: 'clamp',
    });
    const translateY = scrollX.interpolate({
      inputRange,
      outputRange: [18, 0, 18],
      extrapolate: 'clamp',
    });

    return (
      <View
        style={[styles.slidePage, { backgroundColor: slidePalette.bg }]}
        onTouchStart={() => setIsHolding(true)}
        onTouchEnd={() => setIsHolding(false)}
        onTouchCancel={() => setIsHolding(false)}
      >
        {/* Multi-layered rich geometric graphics */}
        <View
          pointerEvents="none"
          style={[styles.orbTopRight, { backgroundColor: slidePalette.orbPrimary }]}
        />
        <View
          pointerEvents="none"
          style={[styles.orbBottomLeft, { backgroundColor: slidePalette.orbSecondary }]}
        />
        <View
          pointerEvents="none"
          style={[styles.diagonalRibbon, { backgroundColor: slidePalette.ribbon }]}
        />
        <View
          pointerEvents="none"
          style={[styles.ringAccent, { borderColor: slidePalette.orbPrimary }]}
        />
        <Text pointerEvents="none" style={styles.watermarkText}>
          {slidePalette.watermark}
        </Text>

        {/* Left/Right Instagram-style tap edges */}
        <Pressable
          onPress={goPrev}
          style={styles.leftTapEdge}
          accessibilityLabel="Slide sebelumnya"
        />
        <Pressable
          onPress={goNext}
          style={styles.rightTapEdge}
          accessibilityLabel="Slide berikutnya"
        />

        <Animated.View
          style={[
            styles.slideAnimatedBody,
            { opacity, transform: [{ scale }, { translateY }] },
          ]}
        >
          {wrapped ? renderSlideContent(index, wrapped) : null}
        </Animated.View>
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {isPrivacyLocked ? (
        <SafeAreaView style={styles.privacyLockWrap}>
          <View style={styles.iconCircle}>
            <ShieldCheck size={36} color={colors.brandTeal} />
          </View>
          <Text style={styles.slideTitle}>wondr Wrapped Dinonaktifkan</Text>
          <Text style={[styles.slideDesc, { color: theme.sub }]}>
            Sesuai pengaturan AI Privacy Vault (UU PDP), agregasi kebiasaan & kilas finansial sedang dimatikan. Aktifkan kembali kapan saja untuk melihat ringkasanmu.
          </Text>
          <PrimaryButton
            label="Buka AI Privacy Vault"
            onPress={() => navigation.navigate('PrivacyVault')}
            style={styles.shareCta}
          />
          <PrimaryButton
            label="Kembali"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={styles.shareCta}
          />
        </SafeAreaView>
      ) : isLoading || !wrapped ? (
        <SafeAreaView style={styles.loadingWrap}>
          <SkeletonShimmer height={280} borderRadius={radius.lg} />
          <SkeletonShimmer height={120} borderRadius={radius.lg} />
        </SafeAreaView>
      ) : (
        <Animated.FlatList
          ref={flatListRef}
          data={[...SLIDE_IDS]}
          keyExtractor={(item) => `wrapped-${item}`}
          renderItem={renderAnimatedSlide}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={() => setIsHolding(true)}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
          getItemLayout={(_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
        />
      )}

      {/* Floating Story Progress Overlay & Controls */}
      {!isPrivacyLocked ? (
      <SafeAreaView
        pointerEvents="box-none"
        edges={['top']}
        style={styles.overlayTop}
      >
        <View style={styles.progressRow}>
          {SLIDE_IDS.map((idx) => {
            const isPast = idx < slideIdx;
            const isCurrent = idx === slideIdx;
            const animatedWidth = progressAnim.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            });

            return (
              <Pressable
                key={idx}
                onPress={() => scrollToSlide(idx)}
                style={styles.progressTrackWrap}
              >
                <View
                  style={[
                    styles.progressTrackBg,
                    { backgroundColor: theme.progressBg },
                  ]}
                >
                  {isPast ? (
                    <View
                      style={[
                        styles.progressFillFull,
                        { backgroundColor: theme.accent },
                      ]}
                    />
                  ) : isCurrent ? (
                    <Animated.View
                      style={[
                        styles.progressFillFull,
                        {
                          backgroundColor: theme.accent,
                          width: slideIdx === TOTAL_SLIDES - 1 ? '100%' : animatedWidth,
                        },
                      ]}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.topBar}>
          <View style={styles.topBarStatus}>
            <Text style={styles.topBarLabel}>
              Kilas Finansial · {slideIdx + 1}/{TOTAL_SLIDES}
            </Text>
            {isManualPaused || isHolding ? (
              <View style={styles.pausedPill}>
                <Text style={styles.pausedPillText}>Dijeda</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.topBarRight}>
            {slideIdx < TOTAL_SLIDES - 1 ? (
              <Pressable
                onPress={() => setIsManualPaused((prev) => !prev)}
                style={({ pressed }) => [styles.controlBtn, pressed && styles.pressed]}
                accessibilityLabel={isManualPaused ? 'Lanjutkan otomatis' : 'Jeda otomatis'}
              >
                {isManualPaused ? (
                  <Play size={16} color={colors.bgPrimary} />
                ) : (
                  <Pause size={16} color={colors.bgPrimary} />
                )}
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [styles.controlBtn, pressed && styles.pressed]}
              accessibilityLabel="Tutup wondr Wrapped"
            >
              <X size={18} color={colors.bgPrimary} />
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
      ) : null}

      {/* Bottom Hint Bar */}
      {!isPrivacyLocked ? (
      <View
        pointerEvents="none"
        style={[
          styles.bottomHintBar,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <Text style={styles.bottomHintText}>
          Geser atau tap tepi layar · Tahan untuk jeda
        </Text>
      </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  privacyLockWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  slidePage: {
    width: SCREEN_WIDTH,
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  orbTopRight: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -100,
    left: -90,
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  diagonalRibbon: {
    position: 'absolute',
    top: '28%',
    left: -60,
    right: -60,
    height: 150,
    transform: [{ rotate: '-14deg' }],
  },
  ringAccent: {
    position: 'absolute',
    bottom: 90,
    right: -45,
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 2,
    opacity: 0.45,
  },
  watermarkText: {
    position: 'absolute',
    bottom: 36,
    alignSelf: 'center',
    fontSize: 108,
    fontWeight: '900',
    color: 'rgba(255,255,255,0.04)',
    letterSpacing: 4,
  },
  leftTapEdge: {
    position: 'absolute',
    top: 110,
    bottom: 70,
    left: 0,
    width: 44,
    zIndex: 5,
  },
  rightTapEdge: {
    position: 'absolute',
    top: 110,
    bottom: 70,
    right: 0,
    width: 44,
    zIndex: 5,
  },
  slideAnimatedBody: {
    paddingHorizontal: spacing.xl + 4,
    zIndex: 10,
  },
  overlayTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  progressTrackWrap: {
    flex: 1,
    paddingVertical: 5,
  },
  progressTrackBg: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFillFull: {
    height: '100%',
    width: '100%',
    borderRadius: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  topBarStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  topBarLabel: {
    ...typography.captionMedium,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  pausedPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  pausedPillText: {
    ...typography.micro,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  controlBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideCenter: {
    gap: spacing.md,
    alignItems: 'center',
  },
  eyebrowPillDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  eyebrowDarkText: {
    ...typography.micro,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  heroHeadline: {
    ...typography.h1,
    fontSize: 27,
    lineHeight: 34,
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  heroCopy: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  statGridRow: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    marginTop: spacing.xs,
  },
  glassStatCard: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    gap: 4,
  },
  glassStatNum: {
    ...typography.h1,
    fontSize: 28,
  },
  glassStatNumSmall: {
    ...typography.h3,
    color: colors.bgPrimary,
  },
  glassStatLabel: {
    ...typography.caption,
    color: '#D1D5DB',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    ...typography.micro,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  slideTitle: {
    ...typography.h1,
    fontSize: 24,
    textAlign: 'center',
    color: colors.bgPrimary,
  },
  bigPct: {
    fontSize: 46,
    fontWeight: '900',
  },
  slideDesc: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 21,
  },
  windowBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(113,212,197,0.55)',
  },
  windowBadgeText: {
    ...typography.captionMedium,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  glassHighlightCard: {
    width: '100%',
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    gap: 4,
    alignItems: 'center',
  },
  glassEyebrow: {
    ...typography.micro,
    fontWeight: '700',
  },
  glassTitle: {
    ...typography.bodyBold,
    color: colors.bgPrimary,
    textAlign: 'center',
  },
  glassSub: {
    ...typography.caption,
    textAlign: 'center',
  },
  slideCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 3,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  slideCtaText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  posterCard: {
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
    ...typography.h3,
    color: colors.brandOrangeDark,
    fontWeight: '800',
  },
  posterPeriodPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  posterPeriodText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  posterClass: {
    ...typography.h2,
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  posterTagline: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  posterDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.xs,
  },
  posterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  posterKey: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  posterVal: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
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
    backgroundColor: 'rgba(255,255,255,0.08)',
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
    ...typography.captionMedium,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  privacySub: {
    ...typography.micro,
    color: '#D1D5DB',
  },
  shareCta: {
    width: '100%',
  },
  bottomHintBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bottomHintText: {
    ...typography.micro,
    color: 'rgba(255,255,255,0.58)',
  },
  pressed: {
    opacity: 0.78,
  },
});
