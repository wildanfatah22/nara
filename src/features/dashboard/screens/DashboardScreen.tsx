import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import {
  FloatingQRISButton,
  SegmentedPillTabs,
  SkeletonShimmer,
} from '@/components';
import { GrowthTabView } from '@/features/growth/components/GrowthTabView';
import { InsightTabView } from '@/features/insight/components/InsightTabView';
import { TransaksiTabView } from '@/features/transaksi/components/TransaksiTabView';
import { useAuthStore } from '@/store/authStore';
import { useUiStore, type DashboardTab } from '@/store/uiStore';
import { colors, radius, spacing } from '@/theme';
import { DashboardHeader } from '../components/DashboardHeader';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

const DASHBOARD_TABS = [
  { key: 'insight', label: 'Insight' },
  { key: 'transaksi', label: 'Transaksi' },
  { key: 'growth', label: 'Growth' },
] as const;

export function DashboardScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const touchActivity = useAuthStore((s) => s.touchActivity);
  const {
    activeDashboardTab,
    setActiveDashboardTab,
    shouldShowDashboardSkeleton,
    setShouldShowDashboardSkeleton,
    openComingSoon,
  } = useUiStore();

  const selectedInsightPeriod = useUiStore((s) => s.selectedInsightPeriod);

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

  const renderTabBody = () => {
    if (shouldShowDashboardSkeleton) {
      return (
        <View style={styles.skeletonWrap}>
          <SkeletonShimmer height={148} borderRadius={radius.lg} />
          <SkeletonShimmer height={180} borderRadius={radius.lg} />
          <SkeletonShimmer height={116} borderRadius={radius.lg} />
        </View>
      );
    }

    switch (activeDashboardTab) {
      case 'insight':
        return (
          <InsightTabView
            onOpenHighlightDetail={(insightId) =>
              navigation.navigate('InsightDetail', { insightId })
            }
            onOpenRekapDetail={() => navigation.navigate('RekapDetail')}
            onOpenCategoryTransactions={(category, type) =>
              navigation.navigate('CategoryTransactions', {
                categoryCode: category.code,
                categoryName: category.name,
                type,
                period: selectedInsightPeriod,
              })
            }
          />
        );
      case 'growth':
        return <GrowthTabView />;
      case 'transaksi':
      default:
        return (
          <TransaksiTabView
            onPressTransfer={() => navigation.navigate('TransferHub')}
          />
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <DashboardHeader onPressHistory={() => navigation.navigate('TransactionHistory')} />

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
        {renderTabBody()}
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
  },
  skeletonWrap: {
    gap: spacing.lg,
  },
  qrisAnchor: {
    position: 'absolute',
    alignSelf: 'center',
  },
});
