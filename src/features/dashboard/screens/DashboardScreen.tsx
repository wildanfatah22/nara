import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { SegmentedPillTabs, SkeletonShimmer } from '@/components';
import { BiometricOfferSheet } from '@/features/auth/components/BiometricOfferSheet';
import { GrowthTabView } from '@/features/growth/components/GrowthTabView';
import { InsightTabView } from '@/features/insight/components/InsightTabView';
import { TransaksiTabView } from '@/features/transaksi/components/TransaksiTabView';
import { apiService } from '@/services';
import { ApiClientError, type EwalletSummaryItem } from '@/services/api/types';
import { queryKeys } from '@/services/api/queryKeys';
import { useAuthStore } from '@/store/authStore';
import { useUiStore, type DashboardTab } from '@/store/uiStore';
import { colors, radius, spacing } from '@/theme';
import { useWidgetSync } from '@/widget/useWidgetSync';
import { DashboardHeader } from '../components/DashboardHeader';
import { NaraFloatingDock } from '../components/NaraFloatingDock';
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
  const activeDashboardTab = useUiStore((s) => s.activeDashboardTab);
  const setActiveDashboardTab = useUiStore((s) => s.setActiveDashboardTab);
  const shouldShowDashboardSkeleton = useUiStore((s) => s.shouldShowDashboardSkeleton);
  const setShouldShowDashboardSkeleton = useUiStore((s) => s.setShouldShowDashboardSkeleton);

  const selectedInsightPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const [notifVisible, setNotifVisible] = useState(false);
  const [hasUnreadNotif, setHasUnreadNotif] = useState(true);

  // Pull down refreshes whatever the open tab shows (balances, insight, growth).
  const queryClient = useQueryClient();
  useWidgetSync();
  const refreshVisibleData = useCallback(
    () => queryClient.refetchQueries({ type: 'active' }),
    [queryClient]
  );
  const { refreshing, onRefresh } = usePullToRefresh(refreshVisibleData);

  const showToast = useUiStore((s) => s.showToast);
  const confirmUnlinkEwallet = useCallback(
    (wallet: EwalletSummaryItem) =>
      Alert.alert(
        `Putuskan sambungan ${wallet.providerName}?`,
        `Saldo ${wallet.providerName} tidak tampil lagi di wondr dan top-up lewat NARA perlu disambungkan ulang.`,
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Putuskan',
            style: 'destructive',
            onPress: async () => {
              try {
                await apiService.unlinkEwallet(wallet.providerCode);
                await queryClient.invalidateQueries({ queryKey: queryKeys.ewalletSummary });
                showToast(`${wallet.providerName} tidak lagi tersambung.`);
              } catch (err) {
                showToast(
                  err instanceof ApiClientError
                    ? err.message
                    : `Gagal memutus sambungan ${wallet.providerName}. Coba lagi.`,
                  'error'
                );
              }
            },
          },
        ]
      ),
    [queryClient, showToast]
  );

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
            onPressBranchLocator={() => navigation.navigate('BranchLocator')}
            onPressTopUpEwallet={(providerCode) =>
              navigation.navigate('EwalletTopup', { providerCode })
            }
            onPressLinkEwallet={(providerCode) =>
              navigation.navigate('EwalletLink', { providerCode })
            }
            onUnlinkEwallet={confirmUnlinkEwallet}
            onPressPortfolio={() => navigation.navigate('Portfolio')}
            onPressAllAccounts={() => navigation.navigate('AllAccounts')}
            onPressAccount={(accountId) => navigation.navigate('AccountInfo', { accountId })}
            onPressWrapped={() => navigation.navigate('WondrWrapped')}
            onPressAskNara={(prompt) =>
              navigation.navigate(
                'SahabatWondr',
                prompt ? { initialPrompt: prompt } : undefined
              )
            }
            onPressVoiceNara={() =>
              navigation.navigate('SahabatWondr', { autoStartVoice: true })
            }
            onPressRewards={() => navigation.navigate('RewardsWallet')}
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
          activeVariant="lime"
          trackColor={colors.bgPrimary}
          inactiveLabelColor={colors.textPrimary}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) + 128 },
        ]}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={touchActivity}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.brandOrange]}
            tintColor={colors.brandOrange}
          />
        }
      >
        {renderTabBody()}
      </ScrollView>

      <NaraFloatingDock
        bottomOffset={Math.max(insets.bottom, spacing.md) + spacing.sm}
        onPressQris={() => navigation.navigate('QrisScanner')}
        onOpenChat={(opts) =>
          navigation.navigate(
            'SahabatWondr',
            opts?.autoStartVoice ? { autoStartVoice: true } : undefined
          )
        }
        onOpenRewards={() => navigation.navigate('RewardsWallet')}
        onTouchActivity={touchActivity}
      />

      <NotificationsSheet
        visible={notifVisible}
        onClose={() => setNotifVisible(false)}
        onAskSahabat={(prompt) =>
          navigation.navigate('SahabatWondr', { initialPrompt: prompt })
        }
        onOpenRewards={() => navigation.navigate('RewardsWallet')}
        onOpenWrapped={() => navigation.navigate('WondrWrapped')}
      />

      <BiometricOfferSheet />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.headerGray,
  },
  tabBarWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    backgroundColor: colors.headerGray,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  skeletonWrap: {
    gap: spacing.lg,
  },
});
