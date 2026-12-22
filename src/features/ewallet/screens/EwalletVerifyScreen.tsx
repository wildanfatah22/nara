import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShieldCheck, Wallet, X } from 'lucide-react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { PrimaryButton } from '@/components';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { ApiClientError } from '@/services/api/types';
import { maskPhone, phoneOnFile } from '@/utils/ewalletLink';
import { providerAccent } from '../utils/providerAccent';

type Props = NativeStackScreenProps<RootStackParamList, 'EwalletVerify'>;

/**
 * Step 2 of linking: stands in for the provider's own approval page.
 * shortcut: mock of the provider app; replace with a deep link / OAuth redirect once a real
 * provider integration exists.
 */
export function EwalletVerifyScreen({ navigation, route }: Props) {
  const { providerCode, providerName, phoneNumber } = route.params;
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  const { data: ewallets } = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });
  const wallet = ewallets?.find((w) => w.providerCode.toUpperCase() === providerCode.toUpperCase());
  const name = wallet?.providerName ?? providerName ?? providerCode;
  const shownPhone = phoneNumber ? maskPhone(phoneNumber) : phoneOnFile(ewallets, providerCode);
  const accent = providerAccent(providerCode);

  // Leaves both link screens and lands back where the user pressed "Sambungin".
  const leave = () => navigation.pop(2);

  const link = useMutation({
    mutationFn: () => apiService.linkEwallet(providerCode, phoneNumber),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.ewalletSummary });
      showToast(`${name} berhasil tersambung.`);
      leave();
    },
    onError: (err) =>
      showToast(
        err instanceof ApiClientError ? err.message : `Gagal menyambungkan ${name}. Coba lagi.`
      ),
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <View
        style={[styles.brandBar, { backgroundColor: accent, paddingTop: insets.top + spacing.md }]}
      >
        <Pressable
          onPress={() => {
            showToast(`Sambungan ${name} dibatalkan.`);
            leave();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Batalkan sambungan"
        >
          <X size={22} color={colors.bgPrimary} />
        </Pressable>
        <Text style={styles.brandName}>{name}</Text>
        <Text style={styles.brandSub}>Halaman simulasi verifikasi {name}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.linkPair}>
          <View style={[styles.pairIcon, { backgroundColor: colors.brandOrange }]}>
            <Text style={styles.pairLetter}>w</Text>
          </View>
          <View style={styles.pairRail} />
          <View style={[styles.pairIcon, { backgroundColor: accent }]}>
            <Wallet size={20} color={colors.bgPrimary} strokeWidth={2.4} />
          </View>
        </View>

        <Text style={styles.title}>wondr by BNI ingin tersambung ke akun {name} kamu</Text>
        <Text style={styles.phone}>{shownPhone ?? ''}</Text>

        <View style={styles.permissions}>
          <Text style={styles.permTitle}>wondr akan bisa</Text>
          <Text style={styles.permItem}>Melihat saldo {name}</Text>
          <Text style={styles.permItem}>Mengisi saldo {name} dari rekening BNI kamu</Text>
        </View>

        <View style={styles.safety}>
          <ShieldCheck size={16} color={colors.tealInk} />
          <Text style={styles.safetyText}>wondr tidak pernah melihat PIN {name} kamu.</Text>
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <PrimaryButton
          label={link.isPending ? 'Menyambungkan…' : 'Izinkan'}
          disabled={link.isPending}
          onPress={() => link.mutate()}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  brandBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.xs,
  },
  brandName: {
    ...typography.h1,
    color: colors.bgPrimary,
    marginTop: spacing.lg,
  },
  brandSub: {
    ...typography.caption,
    color: colors.bgPrimary,
    opacity: 0.85,
  },
  body: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    gap: spacing.lg,
  },
  linkPair: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
  },
  pairIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pairLetter: {
    ...typography.h2,
    color: colors.bgPrimary,
  },
  pairRail: {
    width: 40,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.dotInactive,
    marginHorizontal: spacing.sm,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  phone: {
    ...typography.bodyBold,
    color: colors.textSecondary,
    textAlign: 'center',
    letterSpacing: 1,
  },
  permissions: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  permTitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  permItem: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  safety: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  safetyText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
