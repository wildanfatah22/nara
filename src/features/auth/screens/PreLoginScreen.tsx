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
  CreditCard,
  Fingerprint,
  Headphones,
  QrCode,
  RotateCcw,
  Smartphone,
  Wallet,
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
    bgColor: colors.tileMint,
    icon: <Wallet size={24} color={colors.textPrimary} />,
  },
  {
    key: 'QRIS',
    label: 'QRIS',
    bgColor: '#FDE69A',
    icon: <QrCode size={24} color={colors.textPrimary} />,
  },
  {
    key: 'TapCash',
    label: 'TapCash',
    bgColor: colors.tileOrange,
    icon: <CreditCard size={24} color={colors.textPrimary} />,
  },
  {
    key: 'Mobile Tunai',
    label: 'Mobile Tunai',
    bgColor: colors.tileBlue,
    icon: <Smartphone size={24} color={colors.textPrimary} />,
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
    <View style={[styles.promoSlide, { backgroundColor: item.bgColor || colors.tileLime }]}>
      <View style={styles.promoLeft}>
        <View style={styles.periodPill}>
          <Text style={styles.periodText}>{item.periodLabel}</Text>
        </View>
        <Text style={styles.promoTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.promoSubtitle}>{item.subtitle}</Text>
      </View>
      <View style={styles.promoVisualCard}>
        <Text style={styles.promoTag}>{item.tag}</Text>
        <Text style={styles.promoVisualText}>wondr</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      {/* Bottom decorative corner shapes matching wondr.mp4 */}
      <View style={styles.bottomCornerLime} />
      <View style={styles.bottomCornerTeal} />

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
            <Headphones size={20} color={colors.textPrimary} />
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
            leftIcon={<Fingerprint size={20} color={colors.textPrimary} />}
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
    paddingTop: 56,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.xl,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  promoLeft: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  periodPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  periodText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  promoTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  promoSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  promoVisualCard: {
    width: 112,
    height: 82,
    borderRadius: radius.md,
    backgroundColor: '#006875',
    padding: spacing.sm,
    justifyContent: 'space-between',
  },
  promoTag: {
    ...typography.micro,
    color: colors.brandLime,
    fontWeight: '700',
  },
  promoVisualText: {
    ...typography.h3,
    color: colors.bgPrimary,
    fontWeight: '800',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.borderLight,
  },
  dotActive: {
    width: 14,
    backgroundColor: colors.textPrimary,
  },
  csButton: {
    position: 'absolute',
    right: spacing.xl,
    bottom: -36,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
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
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.xl,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  quickTile: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  loginBtn: {
    width: '100%',
  },
  versionText: {
    ...typography.caption,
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
    bottom: -45,
    left: -30,
    width: 130,
    height: 110,
    borderRadius: 65,
    backgroundColor: colors.brandLime,
    opacity: 0.7,
  },
  bottomCornerTeal: {
    position: 'absolute',
    bottom: -55,
    right: -35,
    width: 150,
    height: 120,
    borderRadius: 75,
    backgroundColor: colors.brandTeal,
    opacity: 0.55,
  },
});
