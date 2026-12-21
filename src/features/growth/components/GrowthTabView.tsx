import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MaintenanceBottomSheet, QueryErrorState, SkeletonShimmer } from '@/components';
import type { GrowthProductItem } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { radius, spacing } from '@/theme';
import { useGrowthOverview } from '../hooks/useGrowthData';
import { AssetPortfolioCard } from './AssetPortfolioCard';
import { ProductCatalogList } from './ProductCatalogList';

interface MaintenanceAlertState {
  visible: boolean;
  title: string;
  message: string;
}

interface GrowthTabViewProps {
  onPressPortfolioCard?: () => void;
}

export function GrowthTabView({ onPressPortfolioCard }: GrowthTabViewProps = {}) {
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const { data, isLoading, isError, isFetching, refetch } = useGrowthOverview();

  const [maintenance, setMaintenance] = useState<MaintenanceAlertState>({
    visible: false,
    title: '',
    message: '',
  });

  const handlePressProduct = (product: GrowthProductItem) => {
    if (!product.isAvailable) {
      setMaintenance({
        visible: true,
        title: product.unavailableTitle ?? `${product.name} lagi tidak tersedia`,
        message:
          product.unavailableMessage ??
          'Kamu bisa kembali setelah jam operasional selesai untuk mengakses fitur ini.',
      });
      return;
    }
    openComingSoon(product.name);
  };

  if (isError && !data) {
    return (
      <QueryErrorState
        subject="data Growth"
        onRetry={() => void refetch()}
        isRetrying={isFetching}
        style={styles.skeletonWrap}
      />
    );
  }

  if (isLoading || !data) {
    return (
      <View style={styles.skeletonWrap}>
        <SkeletonShimmer height={140} borderRadius={radius.lg} />
        <SkeletonShimmer height={110} borderRadius={radius.lg} />
        <SkeletonShimmer height={110} borderRadius={radius.lg} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AssetPortfolioCard
        portfolio={data.portfolio}
        onPressCard={() =>
          onPressPortfolioCard
            ? onPressPortfolioCard()
            : openComingSoon(data.portfolio.categoryName)
        }
      />

      <ProductCatalogList
        products={data.products}
        onPressProduct={handlePressProduct}
      />

      <MaintenanceBottomSheet
        visible={maintenance.visible}
        title={maintenance.title}
        message={maintenance.message}
        onClose={() => setMaintenance((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xxl,
  },
  skeletonWrap: {
    gap: spacing.lg,
  },
});
