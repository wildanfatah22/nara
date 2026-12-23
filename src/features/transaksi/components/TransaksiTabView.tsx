import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { PieChart } from 'lucide-react-native';
import { QueryErrorState, SkeletonShimmer } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { useTransaksiData } from '../hooks/useTransaksiData';
import { ACCOUNT_CARD_HEIGHT, AccountCard } from './AccountCard';
import { NaraCompanionCard } from './NaraCompanionCard';
import { PromoCarousel } from './PromoCarousel';
import { QuickFeatureGrid } from './QuickFeatureGrid';
import type { EwalletSummaryItem } from '@/services/api/types';
import { TopUpSection } from './TopUpSection';
import { WrappedHomeBanner } from './WrappedHomeBanner';

const ACCOUNT_CARD_WIDTH = 276;
const PORTFOLIO_CARD_WIDTH = 112;
const CAROUSEL_GAP = spacing.md;

interface TransaksiTabViewProps {
  onPressTransfer: () => void;
  onPressBranchLocator: () => void;
  onPressTopUpEwallet: (providerCode: string) => void;
  onPressLinkEwallet: (providerCode: string) => void;
  onUnlinkEwallet: (provider: EwalletSummaryItem) => void;
  onPressAllEwallets: () => void;
  onPressPortfolio: () => void;
  onPressAllAccounts: () => void;
  onPressAccount: (accountId: string) => void;
  onPressWrapped: () => void;
  onPressAskNara: (prompt?: string) => void;
  onPressVoiceNara: () => void;
  onPressRewards: () => void;
}

export function TransaksiTabView({
  onPressTransfer,
  onPressBranchLocator,
  onPressTopUpEwallet,
  onPressLinkEwallet,
  onUnlinkEwallet,
  onPressAllEwallets,
  onPressPortfolio,
  onPressAllAccounts,
  onPressAccount,
  onPressWrapped,
  onPressAskNara,
  onPressVoiceNara,
  onPressRewards,
}: TransaksiTabViewProps) {
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const {
    accounts,
    promos,
    ewallets,
    isLoading,
    isAccountsError,
    refetchAccounts,
    isEwalletsError,
    isEwalletsRefetching,
    refetchEwallets,
  } = useTransaksiData();
  const [activeAccountIdx, setActiveAccountIdx] = useState(0);

  const handleAccountScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / (ACCOUNT_CARD_WIDTH + CAROUSEL_GAP));
    setActiveAccountIdx(Math.max(0, Math.min(idx, Math.max(accounts.length - 1, 0))));
  };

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
    if (featureKey === 'Lokasi BNI') {
      onPressBranchLocator();
      return;
    }
    if (featureKey === 'E-Wallet') {
      onPressAllEwallets();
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

        {isAccountsError ? (
          <QueryErrorState subject="rekening" onRetry={() => void refetchAccounts()} />
        ) : null}

        <FlatList
          data={accounts}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.bleed}
          contentContainerStyle={styles.accountList}
          onMomentumScrollEnd={handleAccountScrollEnd}
          ListHeaderComponent={
            <Pressable
              onPress={onPressPortfolio}
              style={({ pressed }) => [styles.portfolioCard, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Lihat Portfolio"
            >
              <View style={styles.portfolioArc} />
              <View style={styles.portfolioCircle}>
                <PieChart size={24} color={colors.textPrimary} strokeWidth={2.4} />
              </View>
              <Text style={styles.portfolioLabel}>Lihat{'\n'}Portfolio</Text>
            </Pressable>
          }
          renderItem={({ item }) => (
            <AccountCard
              account={item}
              width={ACCOUNT_CARD_WIDTH}
              onPress={() => onPressAccount(item.id)}
            />
          )}
        />

        <View style={styles.carouselDots}>
          {accounts.map((acc, idx) => (
            <View
              key={acc.id}
              style={[styles.dot, idx === activeAccountIdx && styles.dotActive]}
            />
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

      {/* wondr Wrapped: its own block on Home (it used to hide in the promo carousel). */}
      <WrappedHomeBanner onPress={onPressWrapped} />

      {/* Promo buat kamu */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Promo buat kamu</Text>
          <Pressable onPress={() => openComingSoon('Semua Promo')}>
            <Text style={styles.sectionLink}>Lihat Semua</Text>
          </Pressable>
        </View>
        <PromoCarousel promos={promos} onPressPromo={(promo) => openComingSoon(promo.title)} />
      </View>

      {/* Top-up kamu */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top-up kamu</Text>
          <Pressable onPress={onPressAllEwallets} accessibilityRole="button">
            <Text style={styles.sectionLink}>Lihat Semua</Text>
          </Pressable>
        </View>
        {isEwalletsError ? (
          <QueryErrorState
            subject="e-wallet"
            onRetry={() => void refetchEwallets()}
            isRetrying={isEwalletsRefetching}
          />
        ) : null}
        <TopUpSection
          ewallets={ewallets}
          onPressProvider={(provider) => {
            if (!provider.isLinked) {
              onPressLinkEwallet(provider.providerCode);
              return;
            }
            onPressTopUpEwallet(provider.providerCode);
          }}
          onLongPressLinked={onUnlinkEwallet}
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
    fontSize: 19,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  sectionLink: {
    ...typography.body,
    color: colors.linkOrange,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  bleed: {
    marginHorizontal: -spacing.lg,
  },
  accountList: {
    gap: CAROUSEL_GAP,
    paddingHorizontal: spacing.lg,
  },
  portfolioCard: {
    width: PORTFOLIO_CARD_WIDTH,
    height: ACCOUNT_CARD_HEIGHT,
    borderRadius: radius.md,
    backgroundColor: colors.tealMint,
    padding: spacing.md,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  portfolioArc: {
    position: 'absolute',
    left: -150,
    bottom: -150,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.tealMintLight,
  },
  portfolioCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portfolioLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    lineHeight: 17,
  },
  carouselDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 7,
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
  pressed: {
    opacity: 0.75,
  },
});
