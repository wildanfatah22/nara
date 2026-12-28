import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronRight,
  FileText,
  History,
  MoreVertical,
  PlusCircle,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { QueryErrorState, SkeletonShimmer, ScreenHeader } from '@/components';
import { useGrowthOverview } from '@/features/growth/hooks/useGrowthData';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatPercentage, formatSignedIDR } from '@/utils/formatters';

type Props = NativeStackScreenProps<RootStackParamList, 'PensionDetail'>;

export function PensionDetailScreen({ navigation }: Props) {
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const { data, isPending, isError, isFetching, refetch } = useGrowthOverview();

  const portfolio = data?.portfolio ?? {
    categoryName: 'Dana Pensiun',
    totalValue: 0,
    growthAmount: 0,
    growthPercentage: 0,
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title="Dana Pensiun"
        align="start"
        right={
          <Pressable
            onPress={() => openComingSoon('Pengaturan Dana Pensiun')}
            style={({ pressed }) => [styles.morePill, pressed && styles.pressed]}
          >
            <MoreVertical size={14} color={colors.textPrimary} />
            <Text style={styles.moreText}>Lainnya</Text>
          </Pressable>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isError && !data ? (
          <QueryErrorState
            subject="data Dana Pensiun"
            onRetry={() => void refetch()}
            isRetrying={isFetching}
          />
        ) : isPending ? (
          <SkeletonShimmer height={140} borderRadius={radius.lg} />
        ) : (
          <View style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View style={styles.summaryTextWrap}>
                <Text style={styles.summaryLabel}>Total saldo</Text>
                <Text style={styles.summaryValue}>{formatIDR(portfolio.totalValue)}</Text>
              </View>
              <View style={styles.badgeIllustration}>
                <Text style={styles.illustrationTag}>DPLK</Text>
              </View>
            </View>
            <View style={styles.summaryFooter}>
              <Text style={styles.growthLabel}>
                Pengembangan{' '}
                <Text style={styles.growthValue}>
                  {formatSignedIDR(portfolio.growthAmount)} (
                  {formatPercentage(portfolio.growthPercentage, 2)})
                </Text>
              </Text>
            </View>
          </View>
        )}

        {/* 3 Quick Actions */}
        <View style={styles.quickActionsRow}>
          {[
            { key: 'Top Up', icon: PlusCircle },
            { key: 'Riwayat', icon: History },
            { key: 'E-Statement', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.key}
                onPress={() => openComingSoon(`${item.key} Dana Pensiun`)}
                style={({ pressed }) => [styles.quickActionItem, pressed && styles.pressed]}
              >
                <View style={styles.quickActionBox}>
                  <Icon size={20} color={colors.brandTealPressed} />
                </View>
                <Text style={styles.quickActionLabel}>{item.key}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Rekening kamu */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Rekening kamu</Text>
          <Pressable onPress={() => openComingSoon('Tambah Rekening DPLK')}>
            <Text style={styles.addAccountLink}>Tambah Rekening</Text>
          </Pressable>
        </View>

        {data ? (
          <Pressable
            onPress={() => openComingSoon('Detail Simponi Moderat')}
            style={({ pressed }) => [styles.dplkAccountCard, pressed && styles.pressed]}
          >
            <View style={styles.dplkTop}>
              <View style={styles.dplkBadge}>
                <Text style={styles.dplkBadgeText}>SM</Text>
              </View>
              <View style={styles.dplkInfo}>
                <Text style={styles.dplkName}>Simponi Moderat</Text>
                <Text style={styles.dplkNumber}>810000000001 · IDR</Text>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </View>

            <View style={styles.dplkDivider} />

            <View style={styles.dplkKv}>
              <Text style={styles.dplkKey}>Saldo terkumpul</Text>
              <Text style={styles.dplkValBold}>{formatIDR(portfolio.totalValue)}</Text>
            </View>
            <View style={styles.dplkKv}>
              <Text style={styles.dplkKey}>Pengembangan</Text>
              <Text style={styles.growthValue}>
                {formatSignedIDR(portfolio.growthAmount)} (
                {formatPercentage(portfolio.growthPercentage, 2)})
              </Text>
            </View>
          </Pressable>
        ) : null}

        <View style={styles.bottomSponsorPill}>
          <Text style={styles.metaText}>
            Dikelola <Text style={styles.managerBrand}>SIMPONI DPLK BNI</Text>
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  morePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  moreText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  summaryCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
    backgroundColor: colors.bgPrimary,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    backgroundColor: colors.portfolioMint,
  },
  summaryTextWrap: {
    gap: 4,
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  summaryValue: {
    ...typography.h1,
    fontSize: 24,
    color: colors.textPrimary,
  },
  badgeIllustration: {
    width: 62,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationTag: {
    ...typography.captionMedium,
    color: colors.tealInkDeep,
    fontWeight: '800',
  },
  summaryFooter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
  growthLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  growthValue: {
    ...typography.captionMedium,
    color: colors.incomeGreen,
    fontWeight: '700',
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
  },
  quickActionItem: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  quickActionBox: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  addAccountLink: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  dplkAccountCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.bgPrimary,
  },
  dplkTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dplkBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.tileLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dplkBadgeText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  dplkInfo: {
    flex: 1,
    gap: 2,
  },
  dplkName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  dplkNumber: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  dplkDivider: {
    height: 1,
    backgroundColor: colors.bgSecondary,
    marginVertical: spacing.xs,
  },
  dplkKv: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dplkKey: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  dplkValBold: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  bottomSponsorPill: {
    alignSelf: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSecondary,
  },
  metaText: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  managerBrand: {
    fontWeight: '700',
    color: colors.tealInkDeep,
  },
  pressed: {
    opacity: 0.78,
  },
});
