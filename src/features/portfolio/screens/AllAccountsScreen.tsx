import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronDown, ChevronRight, ChevronUp } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { SegmentedPillTabs, SkeletonShimmer } from '@/components';
import { useTransaksiData } from '@/features/transaksi/hooks/useTransaksiData';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

type Props = NativeStackScreenProps<RootStackParamList, 'AllAccounts'>;
type AccountTab = 'SAVINGS' | 'CREDIT_CARD';

const TABS = [
  { key: 'SAVINGS', label: 'Tabungan & Giro' },
  { key: 'CREDIT_CARD', label: 'Kartu Kredit' },
] as const;

export function AllAccountsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const { accounts, isLoading } = useTransaksiData();

  const [activeTab, setActiveTab] = useState<AccountTab>(
    route.params?.initialTab ?? 'SAVINGS'
  );
  const [isGroupExpanded, setIsGroupExpanded] = useState(true);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* AppBar */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Semua rekening</Text>
      </View>

      <View style={styles.tabsWrap}>
        <SegmentedPillTabs<AccountTab>
          options={TABS}
          value={activeTab}
          onChange={setActiveTab}
          activeVariant="lime"
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.skeletonWrap}>
            <SkeletonShimmer height={88} borderRadius={radius.lg} />
            <SkeletonShimmer height={88} borderRadius={radius.lg} />
          </View>
        ) : activeTab === 'SAVINGS' ? (
          <>
            <Pressable
              onPress={() => setIsGroupExpanded((prev) => !prev)}
              style={styles.groupHeader}
            >
              <View style={styles.groupLeft}>
                <Text style={styles.groupTitle}>Rupiah</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{accounts.length}</Text>
                </View>
              </View>
              {isGroupExpanded ? (
                <ChevronUp size={18} color={colors.textPrimary} />
              ) : (
                <ChevronDown size={18} color={colors.textPrimary} />
              )}
            </Pressable>

            {isGroupExpanded ? (
              <View style={styles.accountList}>
                {accounts.map((acc) => (
                  <Pressable
                    key={acc.id}
                    onPress={() => openComingSoon(`Detail ${acc.productName}`)}
                    style={({ pressed }) => [styles.accountCard, pressed && styles.pressed]}
                  >
                    <View style={styles.accountInfo}>
                      <View style={styles.titleRow}>
                        <Text style={styles.productName}>{acc.productName}</Text>
                        {acc.isPrimary ? (
                          <View style={styles.utamaBadge}>
                            <Text style={styles.utamaText}>Utama</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.accountNumber}>{acc.accountNumber}</Text>
                      <Text style={styles.balanceRow}>
                        <Text style={styles.balanceLabel}>Saldo efektif: </Text>
                        <Text style={styles.balanceValue}>
                          {formatIDR(acc.effectiveBalance)}
                        </Text>
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.textSecondary} />
                  </Pressable>
                ))}
              </View>
            ) : null}
          </>
        ) : (
          <View style={styles.creditSection}>
            <Text style={styles.groupTitle}>Aktif</Text>

            <Pressable
              onPress={() => openComingSoon('Detail Kartu Kredit')}
              style={({ pressed }) => [styles.creditCard, pressed && styles.pressed]}
            >
              <View style={styles.creditBlueStrip} />
              <View style={styles.creditPatternArc} />
              <View style={styles.creditPatternArcInner} />

              <View style={styles.creditBody}>
                <Text style={styles.creditTitle}>BNI Visa Platinum</Text>
                <Text style={styles.creditPan}>4000 12** **** 9999</Text>

                <View style={styles.creditFooter}>
                  <View>
                    <Text style={styles.creditLimitLabel}>Sisa limit</Text>
                    <Text style={styles.creditLimitVal}>Rp10.000.000</Text>
                  </View>

                  <View style={styles.visaBadge}>
                    <Text style={styles.visaText}>VISA</Text>
                    <Text style={styles.platinumText}>Platinum</Text>
                  </View>
                </View>
              </View>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {activeTab === 'SAVINGS' ? (
        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, spacing.md) },
          ]}
        >
          <Pressable
            onPress={() => openComingSoon('Buka Tabungan Baru')}
            style={({ pressed }) => [styles.outlineCta, pressed && styles.pressed]}
          >
            <Text style={styles.outlineCtaText}>Buka Tabungan Baru</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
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
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  skeletonWrap: {
    gap: spacing.md,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  groupLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  groupTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.brandOrange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countText: {
    ...typography.micro,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  accountList: {
    gap: spacing.md,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  accountInfo: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  productName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  utamaBadge: {
    backgroundColor: colors.incomeGreen,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  utamaText: {
    ...typography.micro,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  accountNumber: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  balanceRow: {
    marginTop: 2,
  },
  balanceLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  balanceValue: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  creditSection: {
    gap: spacing.md,
  },
  creditCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#A7B8F8',
    backgroundColor: colors.bgPrimary,
    overflow: 'hidden',
    minHeight: 148,
    flexDirection: 'row',
  },
  creditBlueStrip: {
    width: 8,
    backgroundColor: '#3B63D6',
  },
  creditPatternArc: {
    position: 'absolute',
    right: -45,
    top: -30,
    width: 190,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#374151',
    opacity: 0.9,
  },
  creditPatternArcInner: {
    position: 'absolute',
    right: -65,
    top: 10,
    width: 150,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#6B7280',
    opacity: 0.45,
  },
  creditBody: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  creditTitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  creditPan: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  creditFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  creditLimitLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  creditLimitVal: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  visaBadge: {
    backgroundColor: colors.bgPrimary,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    alignItems: 'flex-end',
  },
  visaText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1D4ED8',
    fontStyle: 'italic',
  },
  platinumText: {
    fontSize: 8,
    color: colors.textSecondary,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  outlineCta: {
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgPrimary,
  },
  outlineCtaText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.78,
  },
});
