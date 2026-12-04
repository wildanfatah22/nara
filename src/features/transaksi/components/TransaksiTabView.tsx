import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { PieChart } from 'lucide-react-native';
import { SkeletonShimmer } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatShortPeriodMonthYear } from '@/utils/periodUtils';
import { useTransaksiData } from '../hooks/useTransaksiData';
import { AccountCard } from './AccountCard';
import { NaraCompanionCard } from './NaraCompanionCard';
import { PromoCarousel } from './PromoCarousel';
import { QuickFeatureGrid } from './QuickFeatureGrid';
import { TopUpSection } from './TopUpSection';

interface TransaksiTabViewProps {
  onPressTransfer: () => void;
  onPressTopUpGopay: () => void;
  onPressPortfolio: () => void;
  onPressAllAccounts: () => void;
  onPressWrapped: () => void;
  onPressAskNara: (prompt?: string) => void;
  onPressVoiceNara: () => void;
  onPressRewards: () => void;
}

export function TransaksiTabView({
  onPressTransfer,
  onPressTopUpGopay,
  onPressPortfolio,
  onPressAllAccounts,
  onPressWrapped,
  onPressAskNara,
  onPressVoiceNara,
  onPressRewards,
}: TransaksiTabViewProps) {
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const { accounts, promos, ewallets, isLoading } = useTransaksiData();

  if (isLoading && accounts.length === 0) {
    return (
      <View style={styles.skeletonWrap}>
        <SkeletonShimmer height={148} borderRadius={radius.lg} />
        <SkeletonShimmer height={170} borderRadius={radius.lg} />
        <SkeletonShimmer height={112} borderRadius={radius.lg} />
      </View>
    );
  }

  const handleFeatureSelect = (featureKey: string) => {
    if (featureKey === 'Transfer') {
      onPressTransfer();
      return;
    }
    openComingSoon(featureKey);
  };

  return (
    <View style={styles.container}>
      {/* Rekening transaksi kamu */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Rekening transaksi kamu</Text>
          <Pressable onPress={onPressAllAccounts}>
            <Text style={styles.sectionLink}>Lihat Semua</Text>
          </Pressable>
        </View>

        <View style={styles.accountsRow}>
          <Pressable
            onPress={onPressPortfolio}
            style={({ pressed }) => [styles.portfolioShortcut, pressed && styles.pressed]}
          >
            <View style={styles.portfolioCircle}>
              <PieChart size={20} color={colors.bgPrimary} />
            </View>
            <Text style={styles.portfolioLabel}>Lihat Portfolio</Text>
          </Pressable>

          <FlatList
            data={accounts}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.accountList}
            renderItem={({ item }) => <AccountCard account={item} />}
          />
        </View>

        <View style={styles.carouselDots}>
          {accounts.map((acc, idx) => (
            <View key={acc.id} style={[styles.dot, idx === 0 && styles.dotActive]} />
          ))}
        </View>
      </View>

      {/* Fitur pilihan kamu */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Fitur pilihan kamu</Text>
          <Pressable onPress={() => openComingSoon('Atur Fitur Pilihan')}>
            <Text style={styles.sectionLink}>Atur</Text>
          </Pressable>
        </View>
        <QuickFeatureGrid onSelectFeature={handleFeatureSelect} />
      </View>

      {/* NARA Active Companion Card */}
      <NaraCompanionCard
        onPressAskChat={onPressAskNara}
        onPressVoice={onPressVoiceNara}
        onPressRewards={onPressRewards}
      />

      {/* Promo buat kamu */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Promo buat kamu</Text>
          <Pressable onPress={() => openComingSoon('Semua Promo')}>
            <Text style={styles.sectionLink}>Lihat Semua</Text>
          </Pressable>
        </View>
        <PromoCarousel
          promos={[
            {
              id: 'prm_wrapped',
              periodLabel: `Baru · ${formatShortPeriodMonthYear(selectedPeriod)}`,
              title: 'wondr Wrapped & Badge RPG Kamu Sudah Siap!',
              subtitle: 'Kilas Finansial',
              tag: 'Wrapped',
              imageUrl: null,
              bgColor: colors.tileLime,
            },
            ...promos,
          ]}
          onPressPromo={(promo) => {
            if (promo.id === 'prm_wrapped') {
              onPressWrapped();
              return;
            }
            openComingSoon(promo.title);
          }}
        />
      </View>

      {/* Top-up kamu */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top-up kamu</Text>
        </View>
        <TopUpSection
          ewallets={ewallets}
          onPressProvider={(provider) => {
            if (provider.providerCode === 'GOPAY') {
              onPressTopUpGopay();
              return;
            }
            openComingSoon(`Top-up ${provider.providerName}`);
          }}
        />
      </View>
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
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  sectionLink: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  accountsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  portfolioShortcut: {
    width: 64,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  portfolioCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portfolioLabel: {
    ...typography.micro,
    color: colors.textPrimary,
    textAlign: 'center',
    fontWeight: '600',
  },
  accountList: {
    gap: spacing.md,
    paddingRight: spacing.sm,
  },
  carouselDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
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
  pressed: {
    opacity: 0.75,
  },
});
