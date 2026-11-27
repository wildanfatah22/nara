import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FloatingQRISButton,
  SegmentedPillTabs,
  SkeletonShimmer,
} from '@/components';
import { useAuthStore } from '@/store/authStore';
import { useUiStore, type DashboardTab } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { DashboardHeader } from '../components/DashboardHeader';

const DASHBOARD_TABS = [
  { key: 'insight', label: 'Insight' },
  { key: 'transaksi', label: 'Transaksi' },
  { key: 'growth', label: 'Growth' },
] as const;

export function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const touchActivity = useAuthStore((s) => s.touchActivity);
  const {
    activeDashboardTab,
    setActiveDashboardTab,
    shouldShowDashboardSkeleton,
    setShouldShowDashboardSkeleton,
    openComingSoon,
  } = useUiStore();

  useEffect(() => {
    if (!shouldShowDashboardSkeleton) return;
    const timer = setTimeout(() => {
      setShouldShowDashboardSkeleton(false);
    }, 650);
    return () => clearTimeout(timer);
  }, [shouldShowDashboardSkeleton, setShouldShowDashboardSkeleton]);

  const handleTabChange = (tab: DashboardTab) => {
    touchActivity();
    setActiveDashboardTab(tab);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <DashboardHeader />

      <View style={styles.tabBarWrap}>
        <SegmentedPillTabs<DashboardTab>
          options={DASHBOARD_TABS}
          value={activeDashboardTab}
          onChange={handleTabChange}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) + 96 },
        ]}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={touchActivity}
      >
        {shouldShowDashboardSkeleton ? (
          <View style={styles.skeletonWrap}>
            <SkeletonShimmer height={140} borderRadius={radius.lg} />
            <SkeletonShimmer height={180} borderRadius={radius.lg} />
            <SkeletonShimmer height={110} borderRadius={radius.lg} />
          </View>
        ) : (
          <View style={styles.placeholderCard}>
            <Text style={styles.placeholderEyebrow}>
              TAB {activeDashboardTab.toUpperCase()}
            </Text>
            <Text style={styles.placeholderTitle}>
              {activeDashboardTab === 'insight'
                ? 'Highlight & Rekap Keuanganmu'
                : activeDashboardTab === 'growth'
                  ? 'Aset Kamu & Tambah Produk'
                  : 'Rekening, Fitur Pilihan & Promo'}
            </Text>
            <Text style={styles.placeholderBody}>
              Shell Dashboard Phase 2 siap. Konten lengkap tab Insight, Transaksi, dan Growth
              akan diisi pada Phase 3 sesuai desain wondr.mp4.
            </Text>
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.qrisAnchor,
          { bottom: Math.max(insets.bottom, spacing.md) + spacing.sm },
        ]}
      >
        <FloatingQRISButton onPress={() => openComingSoon('QRIS Scanner')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  tabBarWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.bgSecondary,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  skeletonWrap: {
    gap: spacing.lg,
  },
  placeholderCard: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  placeholderEyebrow: {
    ...typography.micro,
    color: colors.brandOrange,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  placeholderTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  placeholderBody: {
    ...typography.body,
    color: colors.textSecondary,
  },
  qrisAnchor: {
    position: 'absolute',
    alignSelf: 'center',
  },
});
