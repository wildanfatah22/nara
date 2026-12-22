import React from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Share2 } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { PrimaryButton, ScreenHeader } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatWIBTimestamp } from '@/utils/formatters';
import { transactionStatusColor } from '../utils/transactionStatus';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionDetail'>;

/** One row of "Bukti Transaksi", opened by tapping it in the history list. */
export function TransactionDetailScreen({ route }: Props) {
  const showToast = useUiStore((s) => s.showToast);
  const { item } = route.params;
  const isIncome = item.type === 'INCOME';
  const signedAmount = `${isIncome ? '+' : '-'}${formatIDR(item.amount)}`;
  const timestamp = formatWIBTimestamp(item.date);
  const statusColor = transactionStatusColor(item.status);

  const rows: [string, string][] = [
    ['Jenis', isIncome ? 'Uang masuk' : 'Uang keluar'],
    ['Keterangan', item.title],
    ['Detail', item.subtitle],
    ['Metode', item.methodLabel],
    ['Waktu', timestamp],
    ['ID Transaksi', item.id],
  ];

  const handleShare = () =>
    Share.share({
      message: [
        'Bukti Transaksi wondr by BNI',
        `${item.title}: ${signedAmount}`,
        `Status: ${item.statusLabel}`,
        `Waktu: ${timestamp}`,
        `ID Transaksi: ${item.id}`,
      ].join('\n'),
    }).catch(() => {
      showToast('Bukti transaksi belum bisa dibagikan. Coba lagi, ya.', 'error');
    });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Detail Transaksi" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Text style={[styles.amount, isIncome && styles.incomeText]}>{signedAmount}</Text>
          <View style={[styles.statusPill, { borderColor: statusColor }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{item.statusLabel}</Text>
          </View>
        </View>

        <View style={styles.card}>
          {rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.rowLabel}>{label}</Text>
              <Text style={styles.rowValue} selectable={label === 'ID Transaksi'}>
                {value}
              </Text>
            </View>
          ))}
        </View>

        <PrimaryButton
          label="Bagikan Bukti"
          variant="secondary"
          onPress={() => void handleShare()}
          leftIcon={<Share2 size={18} color={colors.textPrimary} />}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  amount: {
    ...typography.displayAmount,
    color: colors.textPrimary,
  },
  incomeText: {
    color: colors.incomeGreen,
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  statusText: {
    ...typography.captionMedium,
    fontWeight: '600',
  },
  card: {
    borderRadius: radius.md,
    backgroundColor: colors.bgSecondary,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  rowLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  rowValue: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
});
