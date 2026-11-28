import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ChevronRight,
  Globe,
  ImagePlus,
  Nfc,
  QrCode,
  Zap,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'QrisScanner'>;

export interface SyntheticQrisMerchant {
  id: string;
  merchantName: string;
  merchantPan: string;
  merchantLocation: string;
  categoryCode: string;
  categoryName: string;
}

export const SYNTHETIC_QRIS_MERCHANTS: SyntheticQrisMerchant[] = [
  {
    id: 'mrc_kopi',
    merchantName: 'KOPI KENANGAN KEMANG',
    merchantPan: '9360000000000000001',
    merchantLocation: 'Jakarta Selatan, 12730, ID · WONDR',
    categoryCode: 'FOOD_BEVERAGE',
    categoryName: 'Makanan & Minuman',
  },
  {
    id: 'mrc_mart',
    merchantName: 'MINIMARKET NUSANTARA',
    merchantPan: '9360000000000000002',
    merchantLocation: 'Jakarta Pusat, 10110, ID · WONDR',
    categoryCode: 'SHOPPING',
    categoryName: 'Belanja',
  },
  {
    id: 'mrc_waroeng',
    merchantName: 'WAROENG NUSANTARA',
    merchantPan: '9360000000000000003',
    merchantLocation: 'Bandung, 40115, ID · WONDR',
    categoryCode: 'FOOD_BEVERAGE',
    categoryName: 'Makanan & Minuman',
  },
];

export function QrisScannerScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const openComingSoon = useUiStore((s) => s.openComingSoon);

  const [flashOn, setFlashOn] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [scanLineAnim]);

  const handleOpenMerchantPayment = (merchant: SyntheticQrisMerchant) => {
    setGalleryOpen(false);
    navigation.navigate('QrisPayment', {
      merchantName: merchant.merchantName,
      merchantPan: merchant.merchantPan,
      merchantLocation: merchant.merchantLocation,
      categoryCode: merchant.categoryCode,
      categoryName: merchant.categoryName,
    });
  };

  const scanTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-90, 90],
  });

  return (
    <View style={styles.root}>
      {/* Simulated Camera Viewfinder */}
      <SafeAreaView style={styles.cameraArea} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityLabel="Kembali"
          >
            <ArrowLeft size={22} color={colors.bgPrimary} />
          </Pressable>

          <View style={styles.qrisBrandWrap}>
            <View style={styles.qrisBox}>
              <Text style={styles.qrisLogoText}>QRIS</Text>
            </View>
            <Text style={styles.qrisSupported}>SUPPORTED</Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>

        {/* Scan Target Frame */}
        <Pressable
          onPress={() => handleOpenMerchantPayment(SYNTHETIC_QRIS_MERCHANTS[0])}
          style={styles.scanTargetArea}
        >
          <View style={styles.cornerFrame}>
            <Animated.View
              style={[
                styles.scanBeam,
                { transform: [{ translateY: scanTranslateY }] },
              ]}
            />
            <Text style={styles.scanHint}>
              Tap bingkai QR untuk simulasi scan merchant
            </Text>
          </View>
        </Pressable>

        {/* Viewfinder Bottom Circular Controls: Flash & Gallery */}
        <View style={styles.cameraControls}>
          <Pressable
            onPress={() => setFlashOn((prev) => !prev)}
            style={({ pressed }) => [
              styles.circleControl,
              flashOn && styles.circleControlActive,
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Flash"
          >
            <Zap
              size={20}
              color={flashOn ? colors.textPrimary : colors.bgPrimary}
            />
          </Pressable>

          <Pressable
            onPress={() => setGalleryOpen(true)}
            style={({ pressed }) => [styles.circleControl, pressed && styles.pressed]}
            accessibilityLabel="Pilih QR dari galeri"
          >
            <ImagePlus size={20} color={colors.bgPrimary} />
          </Pressable>
        </View>
      </SafeAreaView>

      {/* Lime Cross-border Banner matching screenshot */}
      <Pressable
        onPress={() => openComingSoon('QRIS Cross-Border')}
        style={({ pressed }) => [styles.crossBorderBanner, pressed && styles.pressed]}
      >
        <View style={styles.bannerLeft}>
          <Globe size={18} color="#0D7D72" />
          <Text style={styles.bannerText} numberOfLines={1}>
            <Text style={styles.bannerBold}>BARU</Text> — Scan QR juga bisa di
            negara-negara ini.
          </Text>
        </View>
        <ChevronRight size={18} color={colors.textPrimary} />
      </Pressable>

      {/* White Bottom Sheet Actions: Kode QR & QRIS Tap */}
      <View
        style={[
          styles.bottomSheet,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => setGalleryOpen(true)}
            style={({ pressed }) => [styles.tileWrap, pressed && styles.pressed]}
          >
            <View style={styles.tileBox}>
              <QrCode size={28} color={colors.warningAmber} />
            </View>
            <Text style={styles.tileLabel}>Kode QR</Text>
          </Pressable>

          <Pressable
            onPress={() => handleOpenMerchantPayment(SYNTHETIC_QRIS_MERCHANTS[0])}
            style={({ pressed }) => [styles.tileWrap, pressed && styles.pressed]}
          >
            <View style={styles.tileBox}>
              <Nfc size={28} color={colors.warningAmber} />
              <View style={styles.baruBadge}>
                <Text style={styles.baruText}>Baru</Text>
              </View>
            </View>
            <Text style={styles.tileLabel}>QRIS Tap</Text>
          </Pressable>
        </View>
      </View>

      {/* Synthetic Merchant Gallery Modal */}
      <Modal
        visible={galleryOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setGalleryOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setGalleryOpen(false)}
          />
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
          >
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Pilih QR Merchant Simulasi</Text>

            {SYNTHETIC_QRIS_MERCHANTS.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => handleOpenMerchantPayment(m)}
                style={({ pressed }) => [styles.merchantRow, pressed && styles.pressed]}
              >
                <View style={styles.merchantMono}>
                  <Text style={styles.merchantMonoText}>
                    {m.merchantName.slice(0, 2)}
                  </Text>
                </View>
                <View style={styles.merchantInfo}>
                  <Text style={styles.merchantName}>{m.merchantName}</Text>
                  <Text style={styles.merchantSub}>
                    PAN {m.merchantPan} · {m.categoryName}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textSecondary} />
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#161D22',
  },
  cameraArea: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrisBrandWrap: {
    alignItems: 'center',
    gap: 2,
  },
  qrisBox: {
    borderWidth: 1.5,
    borderColor: colors.bgPrimary,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: 4,
  },
  qrisLogoText: {
    color: colors.bgPrimary,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  qrisSupported: {
    ...typography.micro,
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 1,
  },
  headerSpacer: {
    width: 36,
  },
  scanTargetArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  cornerFrame: {
    width: '100%',
    height: 220,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(113, 212, 197, 0.35)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  scanBeam: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.brandTeal,
    shadowColor: colors.brandTeal,
    shadowOpacity: 0.9,
    shadowRadius: 10,
  },
  scanHint: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  cameraControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  circleControl: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.75)',
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleControlActive: {
    backgroundColor: colors.brandLime,
    borderColor: colors.brandLime,
  },
  crossBorderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.brandLime,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  bannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bannerText: {
    ...typography.caption,
    color: colors.textPrimary,
    flex: 1,
  },
  bannerBold: {
    fontWeight: '800',
  },
  bottomSheet: {
    backgroundColor: colors.bgPrimary,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xxl,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  tileWrap: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  tileBox: {
    width: 58,
    height: 58,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  baruBadge: {
    position: 'absolute',
    top: -10,
    right: -18,
    backgroundColor: colors.brandLime,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  baruText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  tileLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  modalSheet: {
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  merchantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  merchantMono: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  merchantMonoText: {
    ...typography.bodyBold,
    color: colors.brandTealPressed,
  },
  merchantInfo: {
    flex: 1,
    gap: 2,
  },
  merchantName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  merchantSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.78,
  },
});
