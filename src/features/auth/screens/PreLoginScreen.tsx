import React, { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Fingerprint,
  Headphones,
  RotateCcw,
  ScanQrCode,
  Smartphone,
  WalletMinimal,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { NaraMascot, PrimaryButton, WondrLogo } from '@/components';
import { getWibGreeting } from '@/features/assistant/utils/naraCompanionHelpers';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import type { PromoItem } from '@/services/api/types';
import { mockApiService } from '@/services/mock/mockAdapter';
import { useUiStore } from '@/store/uiStore';
import { colors, naraColors, radius, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PreLogin'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BANNER_HEIGHT = 232;
// Oversized circle whose bottom arc gives the banner its shallow curved edge.
const BANNER_ARC_SIZE = SCREEN_WIDTH * 4.5;
const ICON_COLOR = colors.textPrimary;

const tapCashTextStyle = {
  color: colors.bgPrimary,
  fontSize: 13,
  fontWeight: '800',
  fontStyle: 'italic',
  letterSpacing: -0.4,
} as const;

interface QuickActionConfig {
  key: string;
  label: string;
  bgColor: string;
  icon: React.ReactNode;
}

const QUICK_ACTIONS: readonly QuickActionConfig[] = [
  {
    key: 'E-Wallet',
    label: 'E-Wallet',
    bgColor: colors.brandTeal,
    icon: <WalletMinimal size={28} color={ICON_COLOR} strokeWidth={2.2} />,
  },
  {
    key: 'QRIS',
    label: 'QRIS',
    bgColor: colors.brandYellow,
    icon: <ScanQrCode size={28} color={ICON_COLOR} strokeWidth={2.2} />,
  },
  {
    key: 'TapCash',
    label: 'TapCash',
    bgColor: colors.brandOrangeBright,
    icon: <Text style={tapCashTextStyle}>TapCash</Text>,
  },
  {
    key: 'Mobile Tunai',
    label: 'Mobile Tunai',
    bgColor: colors.brandTeal,
    icon: <Smartphone size={28} color={ICON_COLOR} strokeWidth={2.2} />,
  },
] as const;

export function PreLoginScreen({ navigation }: Props) {
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const showToast = useUiStore((s) => s.showToast);
  const setSelectedVoucherId = useUiStore((s) => s.setSelectedVoucherId);
  const queryClient = useQueryClient();
  const [isResettingDemo, setIsResettingDemo] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const listRef = useRef<FlatList<PromoItem>>(null);

  const handleResetDemo = async () => {
    if (!ENV.USE_MOCK_API || isResettingDemo) return;
    setIsResettingDemo(true);
    try {
      await mockApiService.reset();
      setSelectedVoucherId(null);
      await queryClient.resetQueries();
      showToast('Data demo berhasil direset ke kondisi awal.', 'success');
    } finally {
      setIsResettingDemo(false);
    }
  };

  const { data: promos = [] } = useQuery({
    queryKey: ['promos', 'prelogin'],
    queryFn: () => apiService.getPromos('prelogin'),
  });

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const idx = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
      setActiveSlide(idx);
    },
    []
  );

  const renderPromoSlide = ({ item }: { item: PromoItem }) => (
    <View style={styles.promoSlide}>
      <View
        style={[styles.promoArc, { backgroundColor: item.bgColor || colors.brandPeach }]}
      />
      <View style={styles.promoVisualCircle}>
        <NaraMascot variant="full" mood="happy" pose="waving" size={132} backdrop="ivory" />
      </View>
      <View style={styles.promoLeft}>
        <View style={styles.periodPill}>
          <Text style={styles.periodText}>{item.periodLabel}</Text>
        </View>
        <Text style={styles.promoTitle} numberOfLines={3}>
          {item.title}
        </Text>
        <Text style={styles.promoSubtitle}>{item.subtitle}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      {/* Bottom decorative corner shapes (lime bottom-left, pink bottom-right) */}
      <View style={styles.bottomCornerLime} />
      <View style={styles.bottomCornerPink} />

      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        {/* Top Promo Carousel */}
        <View style={styles.carouselSection}>
          <FlatList
            ref={listRef}
            data={promos}
            keyExtractor={(item) => item.id}
            renderItem={renderPromoSlide}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleMomentumScrollEnd}
          />

          <View style={styles.dotsRow}>
            {promos.map((p, idx) => (
              <View
                key={p.id}
                style={[styles.dot, idx === activeSlide && styles.dotActive]}
              />
            ))}
          </View>

          <Pressable
            onPress={() => openComingSoon('Layanan Pelanggan (CS)')}
            style={({ pressed }) => [styles.csButton, pressed && styles.pressedOpacity]}
            accessibilityLabel="Layanan Pelanggan"
          >
            <Headphones size={22} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* Center Brand Logo + NARA Companion Greeting */}
        <View style={styles.centerLogoWrap}>
          <WondrLogo variant="dark" size="lg" />
          <View style={styles.naraGreetingPill}>
            <NaraMascot variant="head" mood="happy" size={40} backdrop="white" animated />
            <View style={styles.naraGreetingTextWrap}>
              <Text style={styles.naraGreetingTitle}>
                {getWibGreeting()}! Ditemani NARA
              </Text>
              <Text style={styles.naraGreetingSub}>
                Asisten transaksi chat/suara & misi hemat
              </Text>
            </View>
          </View>
        </View>

        {/* Bottom Quick Actions & Login CTA */}
        <View style={styles.bottomSection}>
          <View style={styles.quickRow}>
            {QUICK_ACTIONS.map((action) => (
              <Pressable
                key={action.key}
                onPress={() => openComingSoon(action.label)}
                style={({ pressed }) => [styles.quickItem, pressed && styles.pressedOpacity]}
              >
                <View style={[styles.quickTile, { backgroundColor: action.bgColor }]}>
                  {action.icon}
                </View>
                <Text style={styles.quickLabel} numberOfLines={1}>
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <PrimaryButton
            label="Login"
            onPress={() => navigation.navigate('AuthLogin')}
            leftIcon={<Fingerprint size={22} color={colors.textPrimary} />}
            style={styles.loginBtn}
          />

          <View style={styles.footerMetaRow}>
            <Text style={styles.versionText}>{ENV.APP_VERSION}</Text>
            {ENV.USE_MOCK_API ? (
              <Pressable
                onPress={handleResetDemo}
                disabled={isResettingDemo}
                style={({ pressed }) => [styles.resetDemoBtn, pressed && styles.pressedOpacity]}
              >
                <RotateCcw size={12} color={colors.textSecondary} />
                <Text style={styles.resetDemoText}>
                  {isResettingDemo ? 'Mereset...' : 'Reset Demo'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
    overflow: 'hidden',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
  },
  carouselSection: {
    position: 'relative',
  },
  promoSlide: {
    width: SCREEN_WIDTH,
    height: BANNER_HEIGHT,
    overflow: 'hidden',
    paddingTop: 72,
    paddingHorizontal: spacing.lg,
  },
  promoArc: {
    position: 'absolute',
    bottom: 0,
    left: (SCREEN_WIDTH - BANNER_ARC_SIZE) / 2,
    width: BANNER_ARC_SIZE,
    height: BANNER_ARC_SIZE,
    borderRadius: BANNER_ARC_SIZE / 2,
  },
  promoVisualCircle: {
    position: 'absolute',
    top: -10,
    right: -28,
    width: 206,
    height: 206,
    borderRadius: 103,
    backgroundColor: colors.brandOrangeBright,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  promoLeft: {
    width: SCREEN_WIDTH * 0.5,
    gap: spacing.sm,
  },
  periodPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandOrangeSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  periodText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  promoTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  promoSubtitle: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 7,
    marginTop: spacing.lg,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.dotInactive,
  },
  dotActive: {
    backgroundColor: colors.textPrimary,
  },
  csButton: {
    position: 'absolute',
    right: spacing.lg,
    bottom: -52,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  naraGreetingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    backgroundColor: naraColors.ivory,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
    borderRadius: radius.pill,
    paddingLeft: spacing.xs + 2,
    paddingRight: spacing.lg,
    paddingVertical: spacing.xs + 2,
  },
  naraGreetingTextWrap: {
    gap: 1,
  },
  naraGreetingTitle: {
    ...typography.captionMedium,
    color: naraColors.navy,
    fontWeight: '700',
  },
  naraGreetingSub: {
    ...typography.micro,
    color: naraColors.orangeTextOnIvory,
    fontWeight: '600',
  },
  bottomSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.xxl,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  quickTile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    ...typography.body,
    color: colors.textPrimary,
  },
  loginBtn: {
    width: '100%',
    height: 52,
  },
  versionText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  footerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  resetDemoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  resetDemoText: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  pressedOpacity: {
    opacity: 0.78,
  },
  bottomCornerLime: {
    position: 'absolute',
    bottom: -250,
    left: -220,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: colors.brandLime,
  },
  bottomCornerPink: {
    position: 'absolute',
    bottom: -200,
    right: -190,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.brandPink,
  },
});
