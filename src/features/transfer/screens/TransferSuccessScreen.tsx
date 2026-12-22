import React, { useCallback, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bookmark, Check, ChevronRight, Receipt, Share2, Trophy } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { NaraMascot, PrimaryButton } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { SaveRecipientSheet, type SaveRecipientTarget } from '../components/SaveRecipientSheet';

type Props = NativeStackScreenProps<RootStackParamList, 'TransferSuccess'>;

export function TransferSuccessScreen({ navigation, route }: Props) {
  const { receipt, bankCode } = route.params;
  const insets = useSafeAreaInsets();
  const showToast = useUiStore((s) => s.showToast);
  const setActiveDashboardTab = useUiStore((s) => s.setActiveDashboardTab);
  const setShouldShowDashboardSkeleton = useUiStore((s) => s.setShouldShowDashboardSkeleton);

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
        {/* NARA holds the receipt up from behind its top edge. */}
        <View style={styles.naraHolder}>
          <NaraMascot
            variant="full"
            mood="confident"
            pose="celebrating"
            size={84}
            animated
            accessibilityLabel="NARA merayakan transfer yang berhasil"
          />
        </View>

        <View style={styles.receipt}>
          <View style={styles.receiptHead}>
            <View style={styles.statusRow}>
              <View style={styles.checkDot}>
                <Check size={12} color={colors.bgPrimary} strokeWidth={3} />
              </View>
              <Text style={styles.statusTitle}>Transfer berhasil</Text>
            </View>
            <Text style={styles.amountText}>{formatIDR(receipt.amount)}</Text>
            <Text style={styles.metaText}>{receipt.formattedTimestamp}</Text>
          </View>

          <Perforation />

          <ReceiptLine label="Penerima" value={receipt.recipient.accountHolderName}>
            {receipt.recipient.bankName} {receipt.recipient.accountNumber}
          </ReceiptLine>
          <ReceiptLine label="Sumber dana" value={receipt.sourceAccount.productName}>
            {receipt.sourceAccount.maskedAccountNumber}
          </ReceiptLine>
          <ReceiptLine label="Nominal" value={formatIDR(receipt.amount)} />
          <ReceiptLine label="Biaya admin" value={formatIDR(receipt.adminFee)} />
          <ReceiptLine label="Total" value={formatIDR(receipt.totalAmount)} isTotal />
          <ReceiptLine label="Ref ID" value={receipt.refId} isMeta />
        </View>

        <View style={styles.actionsRow}>
          <ReceiptAction label="Simpan penerima" onPress={handleSaveRecipient}>
            <Bookmark size={18} color={colors.textPrimary} />
          </ReceiptAction>
          <ReceiptAction label="Bagikan" onPress={() => void handleShare()}>
            <Share2 size={18} color={colors.textPrimary} />
          </ReceiptAction>
          <ReceiptAction label="Riwayat" onPress={() => navigation.navigate('TransactionHistory')}>
            <Receipt size={18} color={colors.textPrimary} />
          </ReceiptAction>
        </View>

        <Pressable
          onPress={() => navigation.navigate('RewardsWallet')}
          style={({ pressed }) => [styles.questNudge, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Transfer ini dapat satu stempel quest. Buka quest dan reward"
        >
          <Trophy size={18} color={naraColors.orangeTextOnIvory} />
          <View style={styles.questCopy}>
            <Text style={styles.questTitle}>Transfer ini dapat satu stempel quest</Text>
            <Text style={styles.questSub}>Lihat kartu stempelmu dan klaim hadiahnya</Text>
          </View>
          <ChevronRight size={18} color={naraColors.navy} />
        </Pressable>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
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

function ReceiptLine({
  label,
  value,
  isTotal = false,
  isMeta = false,
  children,
}: {
  label: string;
  value: string;
  isTotal?: boolean;
  /** Small, selectable reference line (Ref ID). */
  isMeta?: boolean;
  /** Second line under the value, e.g. bank and account number. */
  children?: React.ReactNode;
}) {
  return (
    <View style={[styles.line, isMeta && styles.lineMeta]}>
      <Text style={[styles.lineLabel, isTotal && styles.lineLabelTotal, isMeta && styles.metaText]}>
        {label}
      </Text>
      <View style={styles.lineValueCol}>
        <Text
          style={[styles.lineValue, isTotal && styles.lineValueTotal, isMeta && styles.refValue]}
          selectable={isMeta}
        >
          {value}
        </Text>
        {children ? <Text style={styles.lineSub}>{children}</Text> : null}
      </View>
    </View>
  );
}

function ReceiptAction({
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
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.actionIcon}>{children}</View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const NOTCH = 18;

/** Ticket perforation: a dashed rule with a notch bitten out of each side. */
function Perforation() {
  return (
    <View style={styles.perforation}>
      <View style={[styles.notch, styles.notchLeft]} />
      <View style={styles.perforationRule} />
      <View style={[styles.notch, styles.notchRight]} />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgSecondary,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  naraHolder: {
    alignItems: 'center',
    // NARA overlaps the receipt's top edge.
    marginBottom: -22,
    zIndex: 1,
  },
  receipt: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.lg,
  },
  receiptHead: {
    alignItems: 'center',
    gap: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.incomeGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    ...typography.bodyBold,
    color: colors.incomeGreen,
  },
  amountText: {
    ...typography.displayAmount,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  perforation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: -spacing.lg,
    marginVertical: spacing.lg,
  },
  perforationRule: {
    flex: 1,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderLight,
    marginHorizontal: spacing.xs,
  },
  notch: {
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
    backgroundColor: colors.bgSecondary,
  },
  notchLeft: {
    marginLeft: -NOTCH / 2,
  },
  notchRight: {
    marginRight: -NOTCH / 2,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingVertical: 6,
  },
  lineLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  lineLabelTotal: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  lineValueCol: {
    flexShrink: 1,
    alignItems: 'flex-end',
  },
  lineValue: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    textAlign: 'right',
  },
  lineValueTotal: {
    ...typography.h3,
    fontWeight: '700',
  },
  lineSub: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  lineMeta: {
    marginTop: spacing.sm,
  },
  refValue: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginTop: spacing.xl,
  },
  action: {
    alignItems: 'center',
    gap: spacing.xs + 2,
    minWidth: 84,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  questNudge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
    backgroundColor: naraColors.ivory,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  questCopy: {
    flex: 1,
    gap: 2,
  },
  questTitle: {
    ...typography.captionMedium,
    color: naraColors.navy,
    fontWeight: '700',
  },
  questSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bgSecondary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  pressed: {
    opacity: 0.72,
  },
});
