import React, { useCallback, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bookmark,
  Check,
  ChevronRight,
  Receipt,
  Share2,
  Trophy,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { NaraMascot, PrimaryButton } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import {
  SaveRecipientSheet,
  type SaveRecipientTarget,
} from '../components/SaveRecipientSheet';

type Props = NativeStackScreenProps<RootStackParamList, 'TransferSuccess'>;

export function TransferSuccessScreen({ navigation, route }: Props) {
  const { receipt, bankCode } = route.params;
  const insets = useSafeAreaInsets();
  const showToast = useUiStore((s) => s.showToast);
  const setActiveDashboardTab = useUiStore((s) => s.setActiveDashboardTab);
  const setShouldShowDashboardSkeleton = useUiStore(
    (s) => s.setShouldShowDashboardSkeleton
  );

  const [isSaved, setIsSaved] = useState(receipt.recipient.isSaved);
  const [saveTarget, setSaveTarget] = useState<SaveRecipientTarget | null>(null);

  const handleSaveRecipient = () => {
    if (isSaved) {
      showToast('Penerima sudah ada di daftar Tersimpan');
      return;
    }
    setSaveTarget({
      defaultAlias: receipt.recipient.accountHolderName,
      bankCode,
      bankName: receipt.recipient.bankName,
      accountNumber: receipt.recipient.accountNumber,
    });
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: [
          'Bukti Transfer wondr by BNI',
          `Nominal: ${formatIDR(receipt.amount)}`,
          `Penerima: ${receipt.recipient.accountHolderName} (${receipt.recipient.bankName} · ${receipt.recipient.accountNumber})`,
          `Sumber Dana: ${receipt.sourceAccount.productName} · ${receipt.sourceAccount.maskedAccountNumber}`,
          `Waktu: ${receipt.formattedTimestamp}`,
          `Ref ID: ${receipt.refId}`,
        ].join('\n'),
      });
    } catch {
      showToast('Bukti transfer belum bisa dibagikan. Coba lagi, ya.', 'error');
    }
  };

  const handleBackToHome = useCallback(() => {
    setShouldShowDashboardSkeleton(true);
    setActiveDashboardTab('transaksi');
    navigation.reset({
      index: 0,
      routes: [{ name: 'Dashboard' }],
    });
  }, [navigation, setActiveDashboardTab, setShouldShowDashboardSkeleton]);

  // Android Back must not return to Konfirmasi after the money has moved (iOS swipe is
  // already off via gestureEnabled: false); send the user home instead.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        handleBackToHome();
        return true;
      });
      return () => subscription.remove();
    }, [handleBackToHome])
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) + 90 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.illustrationWrap}>
            <NaraMascot
              variant="full"
              mood="confident"
              pose="celebrating"
              size={88}
              backdrop="ivory"
              animated
              accessibilityLabel="NARA merayakan transaksi berhasil"
            />
            <View style={styles.checkBadge}>
              <Check size={16} color={colors.bgPrimary} strokeWidth={3} />
            </View>
          </View>

          <Text style={styles.statusTitle}>Transfer berhasil</Text>
          <Text style={styles.amountText}>{formatIDR(receipt.amount)}</Text>
          <Text style={styles.metaText}>{receipt.formattedTimestamp}</Text>
          <Text style={styles.metaText}>Ref ID: {receipt.refId}</Text>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={handleSaveRecipient}
            style={({ pressed }) => [styles.actionItem, pressed && styles.pressed]}
          >
            <View style={styles.actionCircle}>
              <Bookmark size={20} color={colors.textPrimary} />
            </View>
            <Text style={styles.actionLabel}>Simpan Penerima</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('TransactionHistory')}
            style={({ pressed }) => [styles.actionItem, pressed && styles.pressed]}
          >
            <View style={styles.actionCircle}>
              <Receipt size={20} color={colors.textPrimary} />
            </View>
            <Text style={styles.actionLabel}>Bukti Transaksi</Text>
          </Pressable>

          <Pressable
            onPress={() => void handleShare()}
            style={({ pressed }) => [styles.actionItem, pressed && styles.pressed]}
          >
            <View style={styles.actionCircle}>
              <Share2 size={20} color={colors.textPrimary} />
            </View>
            <Text style={styles.actionLabel}>Bagikan</Text>
          </Pressable>
        </View>

        <View style={styles.summarySection}>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Penerima</Text>
            <Text style={styles.cardTitle}>{receipt.recipient.accountHolderName}</Text>
            <Text style={styles.cardSub}>
              {receipt.recipient.bankName} · {receipt.recipient.accountNumber}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardLabel}>Sumber dana</Text>
            <Text style={styles.cardTitle}>{receipt.sourceAccount.productName}</Text>
            <Text style={styles.cardSub}>
              {receipt.sourceAccount.productName} ·{' '}
              {receipt.sourceAccount.maskedAccountNumber}
            </Text>
          </View>

          <Pressable
            onPress={() => navigation.navigate('RewardsWallet')}
            style={({ pressed }) => [styles.questProgressCard, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Cek progres Quest dan Reward"
          >
            <View style={styles.questBadgeIcon}>
              <Trophy size={18} color={naraColors.orangeTextOnIvory} />
            </View>
            <View style={styles.questCardCopy}>
              <Text style={styles.questCardTitle}>
                Misi Hemat & Rekapmu otomatis terupdate
              </Text>
              <Text style={styles.questCardSub}>
                Cek progres Quest & klaim Badge atau Voucher rewardmu
              </Text>
            </View>
            <ChevronRight size={18} color={naraColors.navy} />
          </Pressable>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <PrimaryButton label="Kembali ke Beranda" onPress={handleBackToHome} />
      </View>

      <SaveRecipientSheet
        target={saveTarget}
        onClose={() => setSaveTarget(null)}
        onSaved={() => setIsSaved(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgSecondary,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxxl,
    gap: spacing.xxl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  illustrationWrap: {
    position: 'relative',
    marginBottom: spacing.sm,
  },
  checkBadge: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.incomeGreen,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.bgSecondary,
  },
  statusTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  amountText: {
    ...typography.displayAmount,
    color: colors.textPrimary,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.sm,
  },
  actionItem: {
    alignItems: 'center',
    gap: spacing.xs + 2,
    width: 96,
  },
  actionCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  summarySection: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: 4,
  },
  cardLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  cardTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  cardSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  questProgressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: naraColors.ivory,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
  },
  questBadgeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questCardCopy: {
    flex: 1,
    gap: 2,
  },
  questCardTitle: {
    ...typography.captionMedium,
    color: naraColors.navy,
    fontWeight: '700',
  },
  questCardSub: {
    ...typography.micro,
    color: colors.textSecondary,
    lineHeight: 15,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  pressed: {
    opacity: 0.72,
  },
});
