import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw, ShieldCheck } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { PrimaryButton, SkeletonShimmer } from '@/components';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, radius } from '@/theme';
import { FEATURES } from '@/config/features';
import { usePrivacyVault } from '../hooks/usePrivacyVault';
import { useWondrWrapped } from '../hooks/useWondrWrapped';
import { useWrappedStoryController } from '../hooks/useWrappedStoryController';
import {
  ActivitySlide,
  CategorySlide,
  IntroSlide,
  PartnerSlide,
  PeakSlide,
  RpgSlide,
  ShareSlide,
  TopListSlide,
} from '../components/wrapped/slides';
import { WrappedShareSheet } from '../components/wrapped/share/WrappedShareSheet';
import { WrappedSlideFrame } from '../components/wrapped/WrappedSlideFrame';
import { WrappedStoryChrome } from '../components/wrapped/WrappedStoryChrome';
import {
  WRAPPED_SLIDE_KEYS,
  WRAPPED_SLIDE_THEMES,
  wrappedShellStyles as styles,
  type WrappedSlideKey,
} from '../components/wrapped/wrappedTheme';

type Props = NativeStackScreenProps<RootStackParamList, 'WondrWrapped'>;

const slideKeyExtractor = (item: WrappedSlideKey) => `wrapped-${item}`;

export function WondrWrappedScreen({ navigation }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const getSlideLayout = useCallback(
    (_: unknown, index: number) => ({ length: screenWidth, offset: screenWidth * index, index }),
    [screenWidth]
  );
  const user = useAuthStore((s) => s.user);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const markWrappedViewed = useUiStore((s) => s.markWrappedViewed);
  const dismissProfileHint = useUiStore((s) => s.dismissProfileHint);
  const { privacySettings } = usePrivacyVault();
  const { data: wrapped, isLoading, isError, refetch } = useWondrWrapped(selectedPeriod);
  // The consent toggle only counts while the Privacy Vault is reachable; otherwise Wrapped is open to all.
  const isPrivacyLocked =
    FEATURES.privacyVault && privacySettings?.allowWrappedAnalytics === false;

  useEffect(() => {
    markWrappedViewed();
    dismissProfileHint();
  }, [dismissProfileHint, markWrappedViewed]);

  // UU PDP privacy-first default: amounts and sensitive details are hidden when sharing.
  const [hideSensitiveOnShare, setHideSensitiveOnShare] = useState(true);

  // Slide whose story card is open in the share sheet (null = closed). Pauses the story.
  const [shareKey, setShareKey] = useState<WrappedSlideKey | null>(null);

  const {
    slideIdx,
    isManualPaused,
    isPaused,
    flatListRef,
    scrollX,
    progress,
    setIsHolding,
    toggleManualPause,
    goNext,
    goPrev,
    scrollToSlide,
    handleMomentumScrollEnd,
  } = useWrappedStoryController(Boolean(wrapped) && !isLoading, shareKey !== null);
  const activeKey = WRAPPED_SLIDE_KEYS[slideIdx] ?? WRAPPED_SLIDE_KEYS[0];
  const accent = WRAPPED_SLIDE_THEMES[activeKey].accent;

  const partnerFirstName = useMemo(() => {
    const raw = wrapped?.topPartner.name ?? 'Siti';
    return raw.split(' ')[0] ?? raw;
  }, [wrapped?.topPartner.name]);

  const handleScrollBeginDrag = useCallback(() => setIsHolding(true), [setIsHolding]);

  const renderSlide = ({ item: key }: { item: WrappedSlideKey }) => {
    if (!wrapped) return null;
    const index = WRAPPED_SLIDE_KEYS.indexOf(key);

    return (
      <WrappedSlideFrame
        slideKey={key}
        scrollX={scrollX}
        isActive={index === slideIdx}
        isPaused={isPaused}
        onHoldChange={setIsHolding}
        onPrev={goPrev}
        onNext={goNext}
      >
        {(beat, theme) => {
          const shared = { data: wrapped, beat, theme };
          switch (key) {
            case 'intro':
              return <IntroSlide {...shared} displayName={user?.displayName ?? 'Nara'} />;
            case 'activity':
              return (
                <ActivitySlide
                  {...shared}
                  onOpenTransactions={() => navigation.navigate('TransactionHistory')}
                />
              );
            case 'category':
              return (
                <CategorySlide
                  {...shared}
                  onOpenCategoryTransactions={() =>
                    navigation.navigate('CategoryTransactions', {
                      categoryCode: wrapped.topCategory.code,
                      categoryName: wrapped.topCategory.name,
                      type: 'EXPENSE',
                      period: wrapped.period,
                    })
                  }
                />
              );
            case 'peak':
              return <PeakSlide {...shared} onOpenRekap={() => navigation.navigate('RekapDetail')} />;
            case 'partner':
              return (
                <PartnerSlide
                  {...shared}
                  partnerFirstName={partnerFirstName}
                  onTransferToPartner={() =>
                    navigation.navigate('SahabatWondr', {
                      initialPrompt: `Transfer ke ${partnerFirstName}`,
                    })
                  }
                />
              );
            case 'top':
              return <TopListSlide {...shared} />;
            case 'rpg':
              return (
                <RpgSlide {...shared} onOpenProfile={() => navigation.navigate('SahabatProfile')} />
              );
            case 'share':
            default:
              return (
                <ShareSlide
                  {...shared}
                  hideSensitiveOnShare={hideSensitiveOnShare}
                  onToggleHideSensitive={setHideSensitiveOnShare}
                  onShare={() => setShareKey('share')}
                />
              );
          }
        }}
      </WrappedSlideFrame>
    );
  };

  if (isPrivacyLocked) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.privacyLockWrap}>
          <View style={styles.iconCircle}>
            <ShieldCheck size={36} color={colors.brandTeal} />
          </View>
          <Text style={styles.lockTitle}>wondr Wrapped Dinonaktifkan</Text>
          <Text style={styles.lockDesc}>
            Sesuai pengaturan AI Privacy Vault (UU PDP), agregasi kebiasaan & kilas finansial sedang
            dimatikan. Aktifkan kembali kapan saja untuk melihat ringkasanmu.
          </Text>
          {FEATURES.privacyVault ? (
            <PrimaryButton
              label="Buka AI Privacy Vault"
              onPress={() => navigation.navigate('PrivacyVault')}
              style={styles.lockCta}
            />
          ) : null}
          <PrimaryButton
            label="Kembali"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={styles.lockCta}
          />
        </SafeAreaView>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.privacyLockWrap}>
          <View style={styles.iconCircle}>
            <RefreshCw size={32} color={colors.brandTeal} />
          </View>
          <Text style={styles.lockTitle}>Wrapped belum bisa dimuat</Text>
          <Text style={styles.lockDesc}>
            Koneksi ke server terputus sebentar. Coba buka lagi, ringkasanmu tetap aman.
          </Text>
          <PrimaryButton label="Coba lagi" onPress={() => refetch()} style={styles.lockCta} />
          <PrimaryButton
            label="Kembali"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={styles.lockCta}
          />
        </SafeAreaView>
      </View>
    );
  }

  if (isLoading || !wrapped) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.loadingWrap}>
          <SkeletonShimmer height={280} borderRadius={radius.lg} />
          <SkeletonShimmer height={120} borderRadius={radius.lg} />
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Animated.FlatList
        ref={flatListRef}
        data={WRAPPED_SLIDE_KEYS}
        keyExtractor={slideKeyExtractor}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={1}
        windowSize={3}
        onScrollBeginDrag={handleScrollBeginDrag}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: true,
        })}
        scrollEventThrottle={16}
        getItemLayout={getSlideLayout}
      />

      <WrappedStoryChrome
        slideIdx={slideIdx}
        accent={accent}
        progress={progress}
        isManualPaused={isManualPaused}
        isPaused={isPaused}
        onSelectSlide={scrollToSlide}
        onTogglePause={toggleManualPause}
        onClose={() => navigation.goBack()}
        onNext={goNext}
        onShare={() => setShareKey(activeKey)}
      />

      <WrappedShareSheet
        slideKey={shareKey}
        data={wrapped}
        hideSensitive={hideSensitiveOnShare}
        onToggleHideSensitive={setHideSensitiveOnShare}
        onClose={() => setShareKey(null)}
      />
    </View>
  );
}
