import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Clock,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BottomSheetModal, NaraMascot, PrimaryButton, SkeletonShimmer } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';
import { usePrivacyVault } from '../hooks/useSahabatWondr';
import { getNaraReactionForScreen } from '../utils/naraStateMapper';

type Props = NativeStackScreenProps<RootStackParamList, 'PrivacyVault'>;

export function PrivacyVaultScreen({ navigation }: Props) {
  const {
    privacySettings,
    isLoading,
    isMutating,
    updateConsent,
    clearMemory,
  } = usePrivacyVault();

  const [confirmClearVisible, setConfirmClearVisible] = useState(false);
  const privacyReaction = getNaraReactionForScreen('privacy_vault');

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>AI Privacy Vault (UU PDP)</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroBanner}>
          <NaraMascot
            variant="full"
            mood={privacyReaction.mood}
            pose={privacyReaction.pose}
            prop={privacyReaction.prop}
            size={96}
            backdrop="ivory"
          />
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroTitle}>Kendali Penuh Data Finansialmu</Text>
            <Text style={styles.heroSub}>
              Sesuai UU PDP No. 27/2022, nomor rekening & saldo tidak pernah dikirim ke LLM publik. Atur izin fitur cerdas di bawah ini kapan saja.
            </Text>
          </View>
        </View>

        {isLoading || !privacySettings ? (
          <View style={styles.skeletonWrap}>
            <SkeletonShimmer height={86} borderRadius={radius.lg} />
            <SkeletonShimmer height={86} borderRadius={radius.lg} />
          </View>
        ) : (
          <>
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Izin Pemrosesan Data AI</Text>

              <View style={styles.toggleRow}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleTitle}>Analisis Anomali Pengeluaran</Text>
                  <Text style={styles.toggleSub}>
                    Membandingkan pengeluaran bulan berjalan dengan baseline untuk mendeteksi kebocoran.
                  </Text>
                </View>
                <Switch
                  value={privacySettings.allowAnomalyAnalysis}
                  disabled={isMutating}
                  onValueChange={(val) =>
                    updateConsent({ allowAnomalyAnalysis: val })
                  }
                  trackColor={{ false: colors.surfaceMuted, true: colors.brandTeal }}
                  thumbColor={colors.bgPrimary}
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleTitle}>
                    Agregasi Kebiasaan & wondr Wrapped
                  </Text>
                  <Text style={styles.toggleSub}>
                    Menyusun kilas transaksi bulanan, pola jam aktif WIB, dan kartu persona RPG.
                  </Text>
                </View>
                <Switch
                  value={privacySettings.allowWrappedAnalytics}
                  disabled={isMutating}
                  onValueChange={(val) =>
                    updateConsent({ allowWrappedAnalytics: val })
                  }
                  trackColor={{ false: colors.surfaceMuted, true: colors.brandTeal }}
                  thumbColor={colors.bgPrimary}
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleTitle}>
                    Personalisasi Quest & Voucher Hemat
                  </Text>
                  <Text style={styles.toggleSub}>
                    Menawarkan tantangan hemat berdasarkan kategori belanja tertinggi kamu.
                  </Text>
                </View>
                <Switch
                  value={privacySettings.allowQuestPersonalization}
                  disabled={isMutating}
                  onValueChange={(val) =>
                    updateConsent({ allowQuestPersonalization: val })
                  }
                  trackColor={{ false: colors.surfaceMuted, true: colors.brandTeal }}
                  thumbColor={colors.bgPrimary}
                />
              </View>
            </View>

            {/* Clear Memory Danger-Safe Card */}
            <View style={styles.sectionCard}>
              <View style={styles.clearHeader}>
                <Trash2 size={18} color={colors.expenseCoral} />
                <Text style={styles.sectionTitle}>Hapus Memori Konteks AI</Text>
              </View>
              <Text style={styles.toggleSub}>
                Menghapus preferensi respons & jejak konteks percakapan asisten tanpa memengaruhi saldo atau mutasi rekeningmu.
              </Text>
              <PrimaryButton
                label="Bersihkan Memori & Preferensi AI"
                variant="secondary"
                disabled={isMutating}
                onPress={() => setConfirmClearVisible(true)}
              />
            </View>

            {/* Consent Audit Log */}
            <View style={styles.sectionCard}>
              <View style={styles.auditHeader}>
                <ShieldCheck size={16} color={colors.brandTealPressed} />
                <Text style={styles.sectionTitle}>
                  Log Audit Persetujuan ({privacySettings.consentVersion})
                </Text>
              </View>
              {privacySettings.auditTrail.map((entry) => (
                <View key={entry.id} style={styles.auditRow}>
                  <Clock size={14} color={colors.textMuted} />
                  <View style={styles.auditBody}>
                    <Text style={styles.auditAction}>{entry.actionLabel}</Text>
                    <Text style={styles.auditTime}>{entry.timestampLabel}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      <BottomSheetModal
        visible={confirmClearVisible}
        onClose={() => setConfirmClearVisible(false)}
        sheetStyle={styles.confirmSheet}
      >
        <View style={styles.handle} />
        <Text style={styles.confirmTitle}>Bersihkan Memori AI?</Text>
        <Text style={styles.confirmDesc}>
          Seluruh konteks percakapan aktif dan feedback highlight akan direset. Saldo rekening & riwayat transaksi bank tidak berubah.
        </Text>
        <PrimaryButton
          label={isMutating ? 'Membersihkan...' : 'Ya, Bersihkan Memori AI'}
          disabled={isMutating}
          onPress={() => {
            clearMemory(undefined, {
              onSuccess: () => setConfirmClearVisible(false),
            });
          }}
        />
        <PrimaryButton
          label="Batal"
          variant="secondary"
          onPress={() => setConfirmClearVisible(false)}
        />
      </BottomSheetModal>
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
    justifyContent: 'space-between',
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
  headerSpacer: {
    width: 34,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.bgSecondary,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.infoMint,
    borderWidth: 1,
    borderColor: colors.brandTeal,
  },
  heroTextWrap: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  heroSub: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  skeletonWrap: {
    gap: spacing.md,
  },
  sectionCard: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  toggleInfo: {
    flex: 1,
    gap: 3,
  },
  toggleTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  toggleSub: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: colors.bgSecondary,
  },
  clearHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  auditHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  auditBody: {
    flex: 1,
    gap: 2,
  },
  auditAction: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  auditTime: {
    ...typography.micro,
    color: colors.textMuted,
  },
  confirmSheet: {
    gap: spacing.md,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
  },
  confirmTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  confirmDesc: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
  },
  pressed: {
    opacity: 0.78,
  },
});
