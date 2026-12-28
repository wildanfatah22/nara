import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { QueryErrorState, SegmentedPillTabs, SkeletonShimmer, ScreenHeader } from '@/components';
import { useAccounts } from '@/features/transaksi/hooks/useTransaksiData';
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
  const { accounts, isPending, isError, isFetching, refetch } = useAccounts();

  const [activeTab, setActiveTab] = useState<AccountTab>(
    route.params?.initialTab ?? 'SAVINGS'
  );
  const [isGroupExpanded, setIsGroupExpanded] = useState(true);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Semua rekening" align="start" />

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
        {isError && accounts.length === 0 ? (
          <QueryErrorState
            subject="daftar rekening"
            onRetry={() => void refetch()}
            isRetrying={isFetching}
          />
        ) : isPending ? (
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
                    onPress={() => navigation.navigate('AccountInfo', { accountId: acc.id })}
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
          <View style={styles.creditEmpty}>
            {/* No credit card data exists in the backend, so never show a sample card. */}
            <Text style={styles.groupTitle}>Belum ada kartu kredit</Text>
            <Text style={styles.creditEmptySub}>Kartu kredit BNI-mu akan muncul di sini.</Text>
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
  creditEmpty: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xl,
  },
  creditEmptySub: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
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
