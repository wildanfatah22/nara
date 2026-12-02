import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  CreditCard,
  Eye,
  EyeOff,
  Info,
  PlusCircle,
  Receipt,
  Landmark,
  Wallet,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { SegmentedPillTabs, SkeletonShimmer } from '@/components';
import { useGrowthOverview } from '@/features/growth/hooks/useGrowthData';
import { useTransaksiData } from '@/features/transaksi/hooks/useTransaksiData';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatIDRMasked } from '@/utils/formatters';
import { formatWibDateLabel } from '@/utils/periodUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'Portfolio'>;
type PortfolioTab = 'ASET' | 'PINJAMAN';
type ExpandedSection = 'SAVINGS' | 'DPLK' | 'CREDIT_CARD' | null;

const PORTFOLIO_TABS = [
  { key: 'ASET', label: 'Aset' },
  { key: 'PINJAMAN', label: 'Pinjaman' },
] as const;

export function PortfolioScreen({ navigation }: Props) {
  const isPortfolioHidden = useUiStore((s) => s.isPortfolioHidden);
  const togglePortfolioHidden = useUiStore((s) => s.togglePortfolioHidden);
  const openComingSoon = useUiStore((s) => s.openComingSoon);

  const { accounts, isLoading: isAccountsLoading } = useTransaksiData();
  const { data: growthData, isLoading: isGrowthLoading } = useGrowthOverview();

  const [activeTab, setActiveTab] = useState<PortfolioTab>('ASET');
  const [expanded, setExpanded] = useState<ExpandedSection>('SAVINGS');

  const savingsTotal = useMemo(
    () => accounts.reduce((sum, acc) => sum + acc.effectiveBalance, 0),
    [accounts]
  );
  const dplkTotal = growthData?.portfolio.totalValue ?? 0;
  const totalAssets = savingsTotal + dplkTotal;
  const totalLoans = 0;
  const asOfDateTime = useMemo(() => formatWibDateLabel(new Date(), true), []);
  const asOfDateOnly = useMemo(() => formatWibDateLabel(new Date(), false), []);

  const displayAmount = (value: number) =>
    isPortfolioHidden ? formatIDRMasked() : formatIDR(value);

  const toggleSection = (section: ExpandedSection) => {
    setExpanded((prev) => (prev === section ? null : section));
  };

  return (
    <View style={styles.root}>
      {/* Pastel teal top decorative background matching wondr Portfolio */}
      <View style={styles.topBackdrop}>
        <View style={styles.backdropCircleLarge} />
        <View style={styles.backdropCircleSmall} />
      </View>

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* AppBar */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityLabel="Kembali"
            >
              <ArrowLeft size={22} color={colors.textPrimary} />
            </Pressable>
            <Text style={styles.headerTitle}>Portfolio kamu</Text>
          </View>

          <Pressable
            onPress={() => navigation.navigate('TransactionHistory')}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityLabel="Bukti Transaksi"
          >
            <Receipt size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* Segmented Switch: Aset | Pinjaman */}
        <View style={styles.tabsWrap}>
          <SegmentedPillTabs<PortfolioTab>
            options={PORTFOLIO_TABS}
            value={activeTab}
            onChange={(tab) => {
              setActiveTab(tab);
              setExpanded(tab === 'ASET' ? 'SAVINGS' : 'CREDIT_CARD');
            }}
            activeVariant="lime"
          />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Total Summary Card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryLabelRow}>
              <Text style={styles.summaryLabel}>
                {activeTab === 'ASET'
                  ? 'Total aset dalam rupiah'
                  : 'Total pinjaman dalam rupiah'}
              </Text>
              {activeTab === 'PINJAMAN' ? (
                <Pressable
                  onPress={() => openComingSoon('Informasi Total Pinjaman')}
                  hitSlop={6}
                >
                  <Info size={14} color={colors.brandOrangeDark} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.summaryAmountRow}>
              <Text style={styles.summaryAmount}>
                {displayAmount(activeTab === 'ASET' ? totalAssets : totalLoans)}
              </Text>
              <Pressable
                onPress={togglePortfolioHidden}
                hitSlop={8}
                style={({ pressed }) => [pressed && styles.pressed]}
                accessibilityLabel={
                  isPortfolioHidden ? 'Tampilkan nominal' : 'Sembunyikan nominal'
                }
              >
                {isPortfolioHidden ? (
                  <EyeOff size={18} color={colors.textPrimary} />
                ) : (
                  <Eye size={18} color={colors.textPrimary} />
                )}
              </Pressable>
            </View>
          </View>

          {isAccountsLoading || isGrowthLoading ? (
            <View style={styles.skeletonWrap}>
              <SkeletonShimmer height={74} borderRadius={radius.lg} />
              <SkeletonShimmer height={74} borderRadius={radius.lg} />
            </View>
          ) : activeTab === 'ASET' ? (
            <View style={styles.stackArea}>
              {/* Stacked Folder Card 1: Tabungan & Giro */}
              <View style={styles.folderCard}>
                <Pressable
                  onPress={() => toggleSection('SAVINGS')}
                  style={[styles.folderHeader, styles.savingsHeader]}
                >
                  <View style={styles.folderTitleRow}>
                    <View style={styles.folderIconCircle}>
                      <Wallet size={17} color={colors.brandOrangeDark} />
                    </View>
                    <Text style={styles.folderTitle}>Tabungan & Giro</Text>
                  </View>
                  <Text style={styles.folderAmount}>{displayAmount(savingsTotal)}</Text>
                </Pressable>

                {expanded === 'SAVINGS' ? (
                  <View style={styles.folderBody}>
                    <View style={styles.bodyRow}>
                      <Text style={styles.bodyBold}>Tabungan</Text>
                      <Text style={styles.bodyBold}>{displayAmount(savingsTotal)}</Text>
                    </View>
                    <View style={styles.bodyRow}>
                      <View style={styles.currencyRow}>
                        <View style={styles.flagBox}>
                          <View style={styles.flagRed} />
                          <View style={styles.flagWhite} />
                        </View>
                        <Text style={styles.currencyCode}>IDR</Text>
                      </View>
                      <Text style={styles.bodyAmount}>{displayAmount(savingsTotal)}</Text>
                    </View>
                    <View style={styles.folderFooter}>
                      <View>
                        <Text style={styles.metaText}>
                          Data per: {asOfDateTime}
                        </Text>
                        <Text style={styles.metaText}>Termasuk saldo tertahan</Text>
                      </View>
                      <Pressable
                        onPress={() =>
                          navigation.navigate('AllAccounts', { initialTab: 'SAVINGS' })
                        }
                      >
                        <Text style={styles.detailLink}>Lihat Detail</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </View>

              {/* Stacked Folder Card 2: DPLK */}
              <View style={[styles.folderCard, styles.stackedOverlap]}>
                <Pressable
                  onPress={() => toggleSection('DPLK')}
                  style={[styles.folderHeader, styles.dplkHeader]}
                >
                  <View style={styles.folderTitleRow}>
                    <View style={styles.folderIconCircle}>
                      <Landmark size={17} color={colors.brandPurple} />
                    </View>
                    <Text style={styles.folderTitle}>DPLK</Text>
                  </View>
                  <Text style={styles.folderAmount}>{displayAmount(dplkTotal)}</Text>
                </Pressable>

                {expanded === 'DPLK' ? (
                  <View style={styles.folderBody}>
                    <View style={styles.bodyRow}>
                      <View style={styles.currencyRow}>
                        <View style={styles.flagBox}>
                          <View style={styles.flagRed} />
                          <View style={styles.flagWhite} />
                        </View>
                        <Text style={styles.currencyCode}>IDR</Text>
                      </View>
                      <Text style={styles.bodyAmount}>{displayAmount(dplkTotal)}</Text>
                    </View>
                    <View style={styles.folderFooter}>
                      <Text style={styles.metaText}>Data per: {asOfDateOnly}</Text>
                      <Pressable onPress={() => navigation.navigate('PensionDetail')}>
                        <Text style={styles.detailLink}>Lihat Detail</Text>
                      </Pressable>
                    </View>
                    <Text style={styles.managerLabel}>
                      Dikelola <Text style={styles.managerBrand}>SIMPONI DPLK BNI</Text>
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : (
            <View style={styles.stackArea}>
              {/* Stacked Folder Card: Kartu Kredit */}
              <View style={styles.folderCard}>
                <Pressable
                  onPress={() => toggleSection('CREDIT_CARD')}
                  style={[styles.folderHeader, styles.creditHeader]}
                >
                  <View style={styles.folderTitleRow}>
                    <View style={styles.folderIconCircle}>
                      <CreditCard size={17} color="#4B6EEB" />
                    </View>
                    <Text style={styles.folderTitle}>Kartu Kredit</Text>
                  </View>
                  <Text style={styles.folderAmount}>{displayAmount(totalLoans)}</Text>
                </Pressable>

                {expanded === 'CREDIT_CARD' ? (
                  <View style={styles.folderBody}>
                    <View style={styles.bodyRow}>
                      <Text style={styles.bodyBold}>Personal</Text>
                      <Text style={styles.bodyBold}>{displayAmount(totalLoans)}</Text>
                    </View>
                    <View style={styles.bodyRow}>
                      <View style={styles.currencyRow}>
                        <View style={styles.flagBox}>
                          <View style={styles.flagRed} />
                          <View style={styles.flagWhite} />
                        </View>
                        <Text style={styles.currencyCode}>IDR</Text>
                      </View>
                      <Text style={styles.bodyAmount}>{displayAmount(totalLoans)}</Text>
                    </View>
                    <View style={styles.folderFooter}>
                      <Text style={styles.metaText}>Data per: {asOfDateTime}</Text>
                      <Pressable
                        onPress={() =>
                          navigation.navigate('AllAccounts', { initialTab: 'CREDIT_CARD' })
                        }
                      >
                        <Text style={styles.detailLink}>Lihat Detail</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </View>
            </View>
          )}

          {/* White bottom curved surface with Tambah Produk */}
          <View style={styles.bottomSheetSurface}>
            <Pressable
              onPress={() => openComingSoon('Tambah Produk')}
              style={({ pressed }) => [styles.addProductBtn, pressed && styles.pressed]}
            >
              <PlusCircle size={18} color={colors.brandOrangeDark} />
              <Text style={styles.addProductText}>Tambah Produk</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  topBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 220,
    backgroundColor: '#C2EFE7',
    overflow: 'hidden',
  },
  backdropCircleLarge: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#D6F7F1',
  },
  backdropCircleSmall: {
    position: 'absolute',
    top: 60,
    left: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#B1E9DF',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  tabsWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: spacing.xs,
    flexGrow: 1,
  },
  summaryCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs + 2,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  summaryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  summaryAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  summaryAmount: {
    ...typography.h2,
    fontSize: 22,
    color: colors.textPrimary,
  },
  skeletonWrap: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  stackArea: {
    paddingHorizontal: spacing.lg,
  },
  folderCard: {
    borderRadius: radius.lg,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  stackedOverlap: {
    marginTop: spacing.md,
  },
  folderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  savingsHeader: {
    backgroundColor: '#FA9E5C',
  },
  dplkHeader: {
    backgroundColor: '#DFD4FF',
  },
  creditHeader: {
    backgroundColor: '#C4CFFF',
  },
  folderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  folderIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  folderTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  folderAmount: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  folderBody: {
    backgroundColor: colors.bgPrimary,
    padding: spacing.lg,
    gap: spacing.md,
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bodyBold: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flagBox: {
    width: 24,
    height: 16,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  flagRed: {
    flex: 1,
    backgroundColor: '#DC2626',
  },
  flagWhite: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  currencyCode: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  bodyAmount: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  folderFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.bgSecondary,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  detailLink: {
    ...typography.bodyBold,
    color: colors.brandOrangeDark,
    textDecorationLine: 'underline',
  },
  managerLabel: {
    ...typography.micro,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingTop: spacing.xs,
  },
  managerBrand: {
    fontWeight: '700',
    color: '#0D7D72',
  },
  bottomSheetSurface: {
    marginTop: spacing.xl,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.bgPrimary,
  },
  addProductBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  addProductText: {
    ...typography.bodyBold,
    color: colors.brandOrangeDark,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.75,
  },
});
