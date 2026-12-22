import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import {
  Fingerprint,
  Headphones,
  RotateCcw,
  ScanQrCode,
  Smartphone,
  WalletMinimal,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { hasPendingDeepLink, onPendingDeepLink } from '@/app/navigation/linking';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, NaraMascot, PrimaryButton, WondrLogo } from '@/components';
import { ENV } from '@/config/env';
import type { PromoItem } from '@/services/api/types';
import { resetMockDemoData } from '@/services';
import { RemoteImage } from '@/features/content/components/RemoteImage';
import { isFirebaseConfigured } from '@/services/firebase/firebaseApp';
import { usePromos } from '@/features/transaksi/hooks/useTransaksiData';
import { useUiStore } from '@/store/uiStore';
import { useBiometricLogin } from '../hooks/useBiometricLogin';
import { colors, radius, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PreLogin'>;

const BANNER_HEIGHT = 232;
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
  const biometric = useBiometricLogin();
  const { width: screenWidth } = useWindowDimensions();
  // Oversized circle whose bottom arc gives the banner its shallow curved edge.
  const arcSize = screenWidth * 4.5;

  // wondr flow: the fingerprint dialog opens over this screen. The password screen opens only
  // when the user picks "Gunakan Password" or biometric login is not set up on this device.
  const handleLogin = async () => {
    const outcome = await biometric.loginWithBiometric();
    if (outcome === 'use_password' || outcome === 'not_enrolled' || outcome === 'revoked') {
      navigation.navigate('AuthLogin');
    }
  };

  // Widget tap while logged out: ask for the fingerprint (or open the password screen) at once.
  // RootNavigator opens the tapped screen after login, so NARA is one scan away.
  useEffect(() => {
    if (hasPendingDeepLink()) void handleLogin();
    return onPendingDeepLink(() => void handleLogin());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once; later links arrive via the listener
  }, []);

  const handleResetDemo = async () => {
    if (!ENV.USE_MOCK_API || isResettingDemo) return;
    setIsResettingDemo(true);
    try {
      await resetMockDemoData();
      setSelectedVoucherId(null);
      await queryClient.resetQueries();
      showToast('Data demo berhasil direset ke kondisi awal.', 'success');
    } catch {
      showToast('Data demo gagal direset. Coba lagi, ya.', 'error');
    } finally {
      setIsResettingDemo(false);
    }
  };

  const { data: promos = [] } = usePromos('prelogin');

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const idx = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
      setActiveSlide(idx);
    },
    [screenWidth]
  );

  const renderPromoSlide = ({ item }: { item: PromoItem }) => (
    <View style={[styles.promoSlide, { width: screenWidth }]}>
      <View
        style={[
          styles.promoArc,
          {
            left: (screenWidth - arcSize) / 2,
            width: arcSize,
            height: arcSize,
            borderRadius: arcSize / 2,
            backgroundColor: item.bgColor || colors.brandPeach,
          },
        ]}
      />
      <View style={styles.promoVisualCircle}>
        <RemoteImage
          uri={item.imageUrl}
          style={styles.promoImage}
          accessibilityLabel={item.title}
          fallback={
            <NaraMascot variant="full" mood="happy" pose="waving" size={132} backdrop="ivory" />
          }
        />
      </View>
      <View style={[styles.promoLeft, { width: screenWidth * 0.5 }]}>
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
      {/* Corner shapes: lime bottom-left, pink bottom-right */}
      <View style={styles.bottomCornerLime} />
      <View style={styles.bottomCornerPink} />

      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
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

        <View style={styles.centerLogoWrap}>
          <WondrLogo variant="dark" size="lg" />
        </View>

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
            onPress={() => void handleLogin()}
            disabled={biometric.isBusy}
            leftIcon={
              biometric.isAvailable ? (
                <Fingerprint size={22} color={colors.textPrimary} />
              ) : undefined
            }
            style={styles.loginBtn}
          />

          <View style={styles.footerMetaRow}>
            {/* Hidden door for content admins; does nothing visible to customers. */}
            <Pressable
              onLongPress={() =>
                isFirebaseConfigured
                  ? navigation.navigate('ContentAdmin')
                  : showToast('Konten remote belum diaktifkan.', 'error')
              }
              delayLongPress={800}
            >
              <Text style={styles.versionText}>{ENV.APP_VERSION}</Text>
            </Pressable>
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

      <BrandedLoader visible={biometric.isBusy} variant="overlay" />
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
    height: BANNER_HEIGHT,
    overflow: 'hidden',
    paddingTop: 72,
    paddingHorizontal: spacing.lg,
  },
  promoArc: {
    position: 'absolute',
    bottom: 0,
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
  promoImage: {
    width: 150,
    height: 150,
  },
  promoLeft: {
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
