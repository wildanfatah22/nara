import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Pressable,
  Share,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pause, Play, ShieldCheck, X } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { PrimaryButton, SkeletonShimmer } from '@/components';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing } from '@/theme';
import { formatIDR, formatPercentage } from '@/utils/formatters';
import { usePrivacyVault, useWondrWrapped } from '../hooks/useSahabatWondr';
import { WrappedSlideContent } from '../components/wrapped/WrappedSlidesContent';
import {
  WRAPPED_SCREEN_WIDTH,
  WRAPPED_SLIDE_DURATION_MS,
  WRAPPED_SLIDE_IDS,
  WRAPPED_SLIDE_THEMES,
  WRAPPED_TOTAL_SLIDES,
  wrappedStyles as styles,
} from '../components/wrapped/wrappedTheme';

type Props = NativeStackScreenProps<RootStackParamList, 'WondrWrapped'>;

export function WondrWrappedScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const markWrappedViewed = useUiStore((s) => s.markWrappedViewed);
  const dismissProfileHint = useUiStore((s) => s.dismissProfileHint);
  const { privacySettings } = usePrivacyVault();
  const { data: wrapped, isLoading, isError } = useWondrWrapped(selectedPeriod);
  const isPrivacyLocked = privacySettings?.allowWrappedAnalytics === false || isError;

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

  const theme = WRAPPED_SLIDE_THEMES[slideIdx] ?? WRAPPED_SLIDE_THEMES[0];
  const isAutoAdvancePaused =
    isLoading || !wrapped || isManualPaused || isHolding || slideIdx === WRAPPED_TOTAL_SLIDES - 1;

  const scrollToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(WRAPPED_TOTAL_SLIDES - 1, nextIndex));
      currentSlideRef.current = clamped;
      progressValRef.current = 0;
      progressAnim.setValue(0);
      setSlideIdx(clamped);
      flatListRef.current?.scrollToIndex({ index: clamped, animated: true });
    },
    [progressAnim]
  );

  const goNext = useCallback(() => {
    if (currentSlideRef.current < WRAPPED_TOTAL_SLIDES - 1) {
      scrollToSlide(currentSlideRef.current + 1);
    }
  }, [scrollToSlide]);

  const goPrev = useCallback(() => {
    if (currentSlideRef.current > 0) {
      scrollToSlide(currentSlideRef.current - 1);
    }
  }, [scrollToSlide]);

  useEffect(() => {
    const id = progressAnim.addListener(({ value }) => {
      progressValRef.current = value;
    });
    return () => progressAnim.removeListener(id);
  }, [progressAnim]);

  useEffect(() => {
    if (isAutoAdvancePaused) {
      progressAnim.stopAnimation();
      return;
    }

    const remainingMs = Math.max(
      180,
      Math.round((1 - progressValRef.current) * WRAPPED_SLIDE_DURATION_MS)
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
      const nextIdx = Math.round(event.nativeEvent.contentOffset.x / WRAPPED_SCREEN_WIDTH);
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

  const renderAnimatedSlide = ({ item: index }: { item: number }) => {
    const slidePalette = WRAPPED_SLIDE_THEMES[index] ?? WRAPPED_SLIDE_THEMES[0];
    const inputRange = [
      (index - 1) * WRAPPED_SCREEN_WIDTH,
      index * WRAPPED_SCREEN_WIDTH,
      (index + 1) * WRAPPED_SCREEN_WIDTH,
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
        <View pointerEvents="none" style={[styles.orbTopRight, { backgroundColor: slidePalette.orbPrimary }]} />
        <View pointerEvents="none" style={[styles.orbBottomLeft, { backgroundColor: slidePalette.orbSecondary }]} />
        <View pointerEvents="none" style={[styles.diagonalRibbon, { backgroundColor: slidePalette.ribbon }]} />
        <View pointerEvents="none" style={[styles.ringAccent, { borderColor: slidePalette.orbPrimary }]} />
        <Text pointerEvents="none" style={styles.watermarkText}>
          {slidePalette.watermark}
        </Text>

        <Pressable onPress={goPrev} style={styles.leftTapEdge} accessibilityLabel="Slide sebelumnya" />
        <Pressable onPress={goNext} style={styles.rightTapEdge} accessibilityLabel="Slide berikutnya" />

        <Animated.View
          style={[styles.slideAnimatedBody, { opacity, transform: [{ scale }, { translateY }] }]}
        >
          {wrapped ? (
            <WrappedSlideContent
              index={index}
              data={wrapped}
              displayName={user?.displayName ?? 'Nara'}
              partnerFirstName={partnerFirstName}
              hideSensitiveOnShare={hideSensitiveOnShare}
              onToggleHideSensitive={setHideSensitiveOnShare}
              onShare={() => void handleShare()}
              onOpenTransactions={() => navigation.navigate('TransactionHistory')}
              onOpenCategoryTransactions={() =>
                navigation.navigate('CategoryTransactions', {
                  categoryCode: wrapped.topCategory.code,
                  categoryName: wrapped.topCategory.name,
                  type: 'EXPENSE',
                  period: wrapped.period,
                })
              }
              onOpenRekap={() => navigation.navigate('RekapDetail')}
              onTransferToPartner={() =>
                navigation.navigate('SahabatWondr', {
                  initialPrompt: `Transfer ke ${partnerFirstName}`,
                })
              }
              onOpenProfile={() => navigation.navigate('SahabatProfile')}
            />
          ) : null}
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
          data={[...WRAPPED_SLIDE_IDS]}
          keyExtractor={(item) => `wrapped-${item}`}
          renderItem={renderAnimatedSlide}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={() => setIsHolding(true)}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
            useNativeDriver: true,
          })}
          scrollEventThrottle={16}
          getItemLayout={(_, index) => ({
            length: WRAPPED_SCREEN_WIDTH,
            offset: WRAPPED_SCREEN_WIDTH * index,
            index,
          })}
        />
      )}

      {!isPrivacyLocked ? (
        <SafeAreaView pointerEvents="box-none" edges={['top']} style={styles.overlayTop}>
          <View style={styles.progressRow}>
            {WRAPPED_SLIDE_IDS.map((idx) => {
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
                  <View style={[styles.progressTrackBg, { backgroundColor: theme.progressBg }]}>
                    {isPast ? (
                      <View style={[styles.progressFillFull, { backgroundColor: theme.accent }]} />
                    ) : isCurrent ? (
                      <Animated.View
                        style={[
                          styles.progressFillFull,
                          {
                            backgroundColor: theme.accent,
                            width: slideIdx === WRAPPED_TOTAL_SLIDES - 1 ? '100%' : animatedWidth,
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
                Kilas Finansial · {slideIdx + 1}/{WRAPPED_TOTAL_SLIDES}
              </Text>
              {isManualPaused || isHolding ? (
                <View style={styles.pausedPill}>
                  <Text style={styles.pausedPillText}>Dijeda</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.topBarRight}>
              {slideIdx < WRAPPED_TOTAL_SLIDES - 1 ? (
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
