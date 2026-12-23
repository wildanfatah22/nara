import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Coins,
  Filter,
  Info,
  QrCode,
  Send,
  Settings,
  Wallet,
  WalletMinimal,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { QueryErrorState, ScreenHeader, SkeletonShimmer } from '@/components';
import { ENV } from '@/config/env';
import { useTransactionHistory } from '@/features/history/hooks/useHistoryData';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import type { TransactionHistoryItem } from '@/services/api/types';
import { DEFAULT_HISTORY_FILTER, useUiStore } from '@/store/uiStore';
import { colors, interaction, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { getDefaultActivePeriod, getRecentMonthPills } from '@/utils/periodUtils';
import { AccountCard, ACCOUNT_CARD_HEIGHT } from '../components/AccountCard';
import { VirtualAccountGlyph } from '../components/QuickFeatureGrid';
import { useAccounts } from '../hooks/useTransaksiData';

type Props = NativeStackScreenProps<RootStackParamList, 'AccountInfo'>;

const ACTIVE_PERIOD = getDefaultActivePeriod(ENV.USE_MOCK_API);
const MONTH_PILLS = getRecentMonthPills(ACTIVE_PERIOD, 6);

type Row =
  | { kind: 'sheet'; key: 'sheet' }
  | { kind: 'date'; key: string; label: string }
  | { kind: 'item'; key: string; item: TransactionHistoryItem }
  | { kind: 'state'; key: 'state' };

function methodIcon(methodLabel: string) {
  switch (methodLabel) {
    case 'QRIS':
      return <QrCode size={22} color={colors.warningAmber} />;
    case 'E-Wallet':
      return <Wallet size={22} color={colors.brandTealPressed} />;
    case 'Transfer':
      return <Send size={22} color={colors.brandTealPressed} />;
    default:
      return <Coins size={22} color={colors.warningAmber} />;
  }
}

/** Info rekening: one account's card, shortcuts and its own transactions per month. */
export function AccountInfoScreen({ navigation, route }: Props) {
  const { accountId } = route.params;
  const { width } = useWindowDimensions();
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const { accounts, isLoading: isAccountLoading } = useAccounts();
  const account = accounts.find((a) => a.id === accountId);

  const [monthKey, setMonthKey] = useState(ACTIVE_PERIOD);
  const filter = useMemo(
    () => ({ ...DEFAULT_HISTORY_FILTER, monthKey, sourceIds: [accountId] }),
    [monthKey, accountId]
  );
  const historyQuery = useTransactionHistory(filter);
  const { refreshing, onRefresh } = usePullToRefresh(historyQuery.refetch);
  const monthScrollRef = useRef<ScrollViewInstance>(null);

  const rows: Row[] = useMemo(() => {
    const list: Row[] = [{ kind: 'sheet', key: 'sheet' }];
    const items = historyQuery.data?.items ?? [];
    if (historyQuery.isLoading || historyQuery.isError || items.length === 0) {
      list.push({ kind: 'state', key: 'state' });
      return list;
    }
    let currentDate = '';
    for (const item of items) {
      if (item.dateGroupLabel !== currentDate) {
        currentDate = item.dateGroupLabel;
        list.push({ kind: 'date', key: `date_${currentDate}`, label: currentDate });
      }
      list.push({ kind: 'item', key: item.id, item });
    }
    return list;
  }, [historyQuery.data, historyQuery.isLoading, historyQuery.isError]);

  const header = (
    <View style={styles.top}>
      <ScreenHeader
        title="Info rekening"
        align="start"
        right={
          <>
            <Pressable
              onPress={() => openComingSoon('Info rekening')}
              hitSlop={6}
              style={({ pressed }) => [styles.iconBtn, pressed && interaction.pressed]}
              accessibilityLabel="Tentang info rekening"
            >
              <Info size={24} color={colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => openComingSoon('Pengaturan rekening')}
              hitSlop={6}
              style={({ pressed }) => [styles.iconBtn, pressed && interaction.pressed]}
              accessibilityLabel="Pengaturan rekening"
            >
              <Settings size={24} color={colors.textPrimary} />
            </Pressable>
          </>
        }
      />

      <View style={styles.cardWrap}>
        {account ? (
          <AccountCard account={account} width={width - spacing.lg * 2} showCopyIcon />
        ) : (
          <SkeletonShimmer height={ACCOUNT_CARD_HEIGHT} borderRadius={radius.md} />
        )}
        {!account && !isAccountLoading ? (
          <Text style={styles.missingText}>Rekening ini tidak ditemukan.</Text>
        ) : null}
      </View>

      <Pressable
        onPress={() => openComingSoon('Lihat Kartu')}
        style={({ pressed }) => [styles.cardBtn, pressed && interaction.pressed]}
        accessibilityRole="button"
      >
        <Text style={styles.cardBtnText}>Lihat Kartu</Text>
      </Pressable>

      <View style={styles.actions}>
        <QuickAction label="Transfer" onPress={() => navigation.navigate('TransferHub')}>
          <Send size={26} color={colors.textPrimary} strokeWidth={2.2} />
        </QuickAction>
        <QuickAction label="E-Wallet" onPress={() => navigation.navigate('EwalletList')}>
          <WalletMinimal size={26} color={colors.textPrimary} strokeWidth={2.2} />
        </QuickAction>
        <QuickAction label="Virtual Account" onPress={() => openComingSoon('Virtual Account')}>
          <VirtualAccountGlyph />
        </QuickAction>
      </View>
    </View>
  );

  const renderRow = ({ item: row }: { item: Row }) => {
    switch (row.kind) {
      case 'sheet':
        return (
          <View style={styles.sheetTop}>
            <View style={styles.handle} />
            <View style={styles.sheetTitleRow}>
              <Text style={styles.sheetTitle}>Semua transaksi</Text>
              <Pressable onPress={() => openComingSoon('e-Statement')} hitSlop={8}>
                <Text style={styles.statementLink}>Lihat e-Statement</Text>
              </Pressable>
            </View>
            <View style={styles.monthRow}>
              <ScrollView
                ref={monthScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.monthStrip}
                // Newest month sits on the right, as in the history screen.
                onContentSizeChange={() => monthScrollRef.current?.scrollToEnd({ animated: false })}
              >
                {MONTH_PILLS.map((m) => {
                  const selected = m.key === monthKey;
                  return (
                    <Pressable
                      key={m.key}
                      onPress={() => setMonthKey(m.key)}
                      style={[styles.monthPill, selected && styles.monthPillActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Text style={styles.monthLabel}>{m.label}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Pressable
                onPress={() => openComingSoon('Filter transaksi')}
                hitSlop={8}
                style={styles.filterBtn}
                accessibilityLabel="Filter transaksi"
              >
                <Filter size={26} color={colors.textPrimary} />
              </Pressable>
            </View>
          </View>
        );
      case 'date':
        return (
          <View style={styles.whiteRow}>
            <Text style={styles.dateHeader}>{row.label}</Text>
          </View>
        );
      case 'item': {
        const tx = row.item;
        const isIncome = tx.type === 'INCOME';
        return (
          <Pressable
            onPress={() => navigation.navigate('TransactionDetail', { item: tx })}
            style={({ pressed }) => [styles.whiteRow, styles.txRow, pressed && interaction.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${tx.title}, ${formatIDR(tx.amount)}`}
          >
            <View style={styles.txIcon}>{methodIcon(tx.methodLabel)}</View>
            <View style={styles.txMiddle}>
              <Text style={styles.txTitle} numberOfLines={1}>
                {tx.title}
              </Text>
              <Text style={styles.txSubtitle} numberOfLines={1}>
                {tx.subtitle}
              </Text>
            </View>
            <Text style={[styles.txAmount, isIncome && styles.txIncome]}>
              {isIncome ? `+${formatIDR(tx.amount)}` : `-${formatIDR(tx.amount)}`}
            </Text>
          </Pressable>
        );
      }
      case 'state':
        return (
          <View style={[styles.whiteRow, styles.stateBox]}>
            {historyQuery.isLoading ? (
              <>
                <SkeletonShimmer width="45%" height={18} />
                <SkeletonShimmer height={56} borderRadius={radius.md} />
                <SkeletonShimmer height={56} borderRadius={radius.md} />
                <SkeletonShimmer height={56} borderRadius={radius.md} />
              </>
            ) : historyQuery.isError ? (
              <QueryErrorState
                subject="transaksi rekening ini"
                onRetry={() => void historyQuery.refetch()}
                isRetrying={historyQuery.isFetching}
              />
            ) : (
              <>
                <Text style={styles.emptyTitle}>Belum ada transaksi di bulan ini</Text>
                <Text style={styles.emptyDesc}>Pilih bulan lain untuk melihat transaksi.</Text>
              </>
            )}
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={renderRow}
        ListHeaderComponent={header}
        ListFooterComponent={<View style={styles.footerFill} />}
        // Index 0 is the header; the sheet top (rows[0]) sticks once the card scrolls away.
        stickyHeaderIndices={[1]}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.brandOrange]}
            tintColor={colors.brandOrange}
          />
        }
      />
    </SafeAreaView>
  );
}

function QuickAction({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && interaction.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.actionTile}>{children}</View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.headerGray,
  },
  listContent: {
    flexGrow: 1,
  },
  top: {
    paddingBottom: spacing.xl,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrap: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  missingText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  cardBtn: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.textSecondary,
    alignItems: 'center',
  },
  cardBtnText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  action: {
    alignItems: 'center',
    gap: spacing.sm,
    width: 110,
  },
  actionTile: {
    width: 62,
    height: 62,
    borderRadius: 16,
    backgroundColor: colors.brandTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  sheetTop: {
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.dotInactive,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  sheetTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  statementLink: {
    ...typography.bodyBold,
    color: colors.brandOrange,
    textDecorationLine: 'underline',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  monthStrip: {
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
  },
  monthPill: {
    paddingHorizontal: spacing.lg + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  monthPillActive: {
    backgroundColor: colors.brandLime,
  },
  monthLabel: {
    ...typography.body,
    color: colors.textPrimary,
  },
  filterBtn: {
    paddingLeft: spacing.sm,
    paddingRight: spacing.lg,
  },
  whiteRow: {
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.lg,
  },
  dateHeader: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  txIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txMiddle: {
    flex: 1,
    gap: 4,
  },
  txTitle: {
    ...typography.body,
    color: colors.textPrimary,
  },
  txSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  txAmount: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    alignSelf: 'flex-start',
  },
  txIncome: {
    color: colors.incomeGreen,
  },
  stateBox: {
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyDesc: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  footerFill: {
    flexGrow: 1,
    minHeight: 400,
    backgroundColor: colors.bgPrimary,
  },
});
