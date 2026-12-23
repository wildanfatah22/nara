import React from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, Wallet } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { QueryErrorState, ScreenHeader, SkeletonShimmer } from '@/components';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import type { EwalletSummaryItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { useConfirmUnlinkEwallet } from '../hooks/useConfirmUnlinkEwallet';
import { providerAccent } from '../utils/providerAccent';

type Props = NativeStackScreenProps<RootStackParamList, 'EwalletList'>;

/** Every e-wallet provider: linked ones open top-up, the rest open the linking flow. */
export function EwalletListScreen({ navigation }: Props) {
  const confirmUnlink = useConfirmUnlinkEwallet();
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });
  const { refreshing, onRefresh } = usePullToRefresh(refetch);
  const linkedFirst = [...(data ?? [])].sort((a, b) => Number(b.isLinked) - Number(a.isLinked));

  const openProvider = (item: EwalletSummaryItem) =>
    item.isLinked
      ? navigation.navigate('EwalletTopup', { providerCode: item.providerCode })
      : navigation.navigate('EwalletLink', {
          providerCode: item.providerCode,
          providerName: item.providerName,
        });

  const renderBody = () => {
    if (isPending) {
      return (
        <View style={styles.list}>
          {[0, 1, 2].map((i) => (
            <SkeletonShimmer key={i} height={72} borderRadius={radius.md} />
          ))}
        </View>
      );
    }
    if (isError && !data) {
      return (
        <QueryErrorState
          subject="e-wallet"
          onRetry={() => void refetch()}
          isRetrying={isFetching}
          style={styles.list}
        />
      );
    }
    return (
      <FlatList
        data={linkedFirst}
        keyExtractor={(item) => item.providerCode}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.empty}>Belum ada e-wallet yang bisa disambungkan.</Text>
        }
        ListFooterComponent={
          linkedFirst.some((w) => w.isLinked) ? (
            <Text style={styles.hint}>Tekan lama e-wallet yang tersambung untuk memutusnya.</Text>
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => openProvider(item)}
            onLongPress={item.isLinked ? () => confirmUnlink(item) : undefined}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={
              item.isLinked ? `Top-up ${item.providerName}` : `Sambungkan ${item.providerName}`
            }
          >
            <View style={[styles.logo, { backgroundColor: providerAccent(item.providerCode) }]}>
              <Wallet size={22} color={colors.bgPrimary} strokeWidth={2.4} />
            </View>
            <View style={styles.texts}>
              <Text style={styles.name}>{item.providerName}</Text>
              <Text style={styles.status}>
                {item.isLinked ? `Saldo ${formatIDR(item.balance ?? 0)}` : 'Belum tersambung'}
              </Text>
            </View>
            {item.isLinked ? (
              <ChevronRight size={20} color={colors.textSecondary} />
            ) : (
              <View style={styles.connectPill}>
                <Text style={styles.connectText}>Sambungin</Text>
              </View>
            )}
          </Pressable>
        )}
      />
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="E-Wallet" />
      {renderBody()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.tealMintLight,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  status: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  connectPill: {
    backgroundColor: colors.brandTeal,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  connectText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  hint: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
});
