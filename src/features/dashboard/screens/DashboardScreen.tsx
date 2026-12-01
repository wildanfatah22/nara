import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import {
  FloatingQRISButton,
  NaraMascot,
  SegmentedPillTabs,
  SkeletonShimmer,
} from '@/components';
import { prefetchAssistantContext } from '@/features/assistant/hooks/useSahabatWondr';
import { GrowthTabView } from '@/features/growth/components/GrowthTabView';
import { InsightTabView } from '@/features/insight/components/InsightTabView';
import { TransaksiTabView } from '@/features/transaksi/components/TransaksiTabView';
import { useAuthStore } from '@/store/authStore';
import { useUiStore, type DashboardTab } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { DashboardHeader } from '../components/DashboardHeader';
import { NotificationsSheet } from '../components/NotificationsSheet';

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
  } = useUiStore();

  const selectedInsightPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const [notifVisible, setNotifVisible] = useState(false);
  const [hasUnreadNotif, setHasUnreadNotif] = useState(true);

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
            onOpenWrapped={() => navigation.navigate('WondrWrapped')}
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
        return (
          <GrowthTabView
            onPressPortfolioCard={() => navigation.navigate('PensionDetail')}
          />
        );
      case 'transaksi':
      default:
        return (
          <TransaksiTabView
            onPressTransfer={() => navigation.navigate('TransferHub')}
            onPressTopUpGopay={() =>
              navigation.navigate('SahabatWondr', {
                initialPrompt: 'Isi GoPay 100rb',
              })
            }
            onPressPortfolio={() => navigation.navigate('Portfolio')}
            onPressAllAccounts={() => navigation.navigate('AllAccounts')}
            onPressWrapped={() => navigation.navigate('WondrWrapped')}
          />
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <DashboardHeader
        onPressHistory={() => navigation.navigate('TransactionHistory')}
        onPressProfile={() => {
          touchActivity();
          navigation.navigate('SahabatProfile');
        }}
        hasUnreadNotifications={hasUnreadNotif}
        onPressNotifications={() => {
          setHasUnreadNotif(false);
          setNotifVisible(true);
        }}
      />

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
        pointerEvents="box-none"
        style={[
          styles.qrisAnchor,
          { bottom: Math.max(insets.bottom, spacing.md) + spacing.sm },
        ]}
      >
        <FloatingQRISButton
          onPress={() => {
            touchActivity();
            navigation.navigate('QrisScanner');
          }}
        />

        <Pressable
          onPressIn={() => {
            prefetchAssistantContext();
          }}
          onPress={() => {
            touchActivity();
            navigation.navigate('SahabatWondr');
          }}
          style={({ pressed }) => [styles.sahabatBtn, pressed && styles.sahabatPressed]}
          accessibilityRole="button"
          accessibilityLabel="Buka Sahabat Wondr bersama NARA"
        >
          <NaraMascot variant="head" size={32} backdrop="ivory" animated />
          <Text style={styles.sahabatLabel}>Sahabat</Text>
        </Pressable>
      </View>

      <NotificationsSheet
        visible={notifVisible}
        onClose={() => setNotifVisible(false)}
        onAskSahabat={(prompt) =>
          navigation.navigate('SahabatWondr', { initialPrompt: prompt })
        }
        onOpenRewards={() => navigation.navigate('RewardsWallet')}
        onOpenWrapped={() => navigation.navigate('WondrWrapped')}
      />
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
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    zIndex: 20,
  },
  sahabatBtn: {
    height: 50,
    paddingLeft: spacing.sm + 2,
    paddingRight: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTeal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 7,
  },
  sahabatPressed: {
    transform: [{ scale: 0.96 }],
    backgroundColor: colors.brandTealPressed,
  },
  sahabatLabel: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
});
