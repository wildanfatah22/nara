import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bookmark, Check, ChevronRight, Copy, History, Share2, Trophy } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { NaraMascot, PrimaryButton } from '@/components';
import { useRewardsWallet } from '@/features/assistant/hooks/useRewards';
import type { QuestItem } from '@/services/api/types';
import { queryKeys } from '@/services/api/queryKeys';
import { useUiStore } from '@/store/uiStore';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { SaveRecipientSheet, type SaveRecipientTarget } from '../components/SaveRecipientSheet';

type Props = NativeStackScreenProps<RootStackParamList, 'TransferSuccess'>;

export function TransferSuccessScreen({ navigation, route }: Props) {
  const { receipt, bankCode, fromChat, methodLabel, kind } = route.params;
  const isTransfer = (kind ?? 'TRANSFER') === 'TRANSFER';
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
          isTransfer ? 'Bukti Transfer wondr by BNI' : 'Bukti Transaksi wondr by BNI',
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

  const handleCopyRef = async () => {
    try {
      await Clipboard.setStringAsync(receipt.refId);
      showToast('Ref ID disalin');
    } catch {
      showToast('Ref ID belum bisa disalin. Coba lagi, ya.', 'error');
    }
  };

  // The debit just moved quest progress on the server: read it fresh.
  const queryClient = useQueryClient();
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.assistant.rewards });
  }, [queryClient]);
  const stampQuest = pickStampQuest(useRewardsWallet().data?.quests);

  const handleBackToChat = () => {
    navigation.reset({ index: 1, routes: [{ name: 'Dashboard' }, { name: 'SahabatWondr' }] });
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
              <Text style={styles.statusTitle}>{SUCCESS_TITLE[kind ?? 'TRANSFER']}</Text>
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
          <ReceiptLine
            label={methodLabel ? `Biaya ${methodLabel}` : 'Biaya'}
            value={formatIDR(receipt.adminFee)}
          />
          <View style={styles.totalDivider} />
          <ReceiptLine label="Total" value={formatIDR(receipt.totalAmount)} isTotal />

          <View style={styles.refBox}>
            <View style={styles.refText}>
              <Text style={styles.refLabel}>Ref ID</Text>
              <Text style={styles.refValue} selectable>
                {receipt.refId}
              </Text>
            </View>
            <Pressable
              onPress={() => void handleCopyRef()}
              style={({ pressed }) => [styles.copyBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Salin Ref ID"
              hitSlop={6}
            >
              <Copy size={16} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.actionsRow}>
          {isTransfer && (
            <ReceiptAction label="Simpan penerima" onPress={handleSaveRecipient}>
              <Bookmark size={18} color={colors.textPrimary} />
            </ReceiptAction>
          )}
          <ReceiptAction label="Bagikan bukti" onPress={() => void handleShare()}>
            <Share2 size={18} color={colors.textPrimary} />
          </ReceiptAction>
          <ReceiptAction
            label="Lihat riwayat"
            onPress={() => navigation.navigate('TransactionHistory')}
          >
            <History size={18} color={colors.textPrimary} />
          </ReceiptAction>
        </View>

        <Pressable
          onPress={() => navigation.navigate('RewardsWallet')}
          style={({ pressed }) => [styles.questNudge, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={
            stampQuest
              ? `${stampTitle(stampQuest)}. ${stampLine(stampQuest)}. Buka quest dan reward`
              : 'Buka quest dan reward. Ambil quest untuk mengumpulkan stempel dari transfer'
          }
        >
          <View style={styles.questIcon}>
            <Trophy size={18} color={naraColors.orangeTextOnIvory} />
          </View>
          {stampQuest ? (
            <View style={styles.questCopy}>
              <Text style={styles.questTitle}>{stampTitle(stampQuest)}</Text>
              <View style={styles.stampRow}>
                {Array.from({ length: Math.min(stampQuest.targetCount ?? 0, MAX_STAMPS) }).map(
                  (_, idx) => (
                    <View
                      key={idx}
                      style={[styles.stamp, idx < (stampQuest.currentCount ?? 0) && styles.stampOn]}
                    />
                  )
                )}
                <Text style={styles.stampText}>{stampLine(stampQuest)}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.questCopy}>
              {/* No running stamp quest: this transfer earned nothing, so don't claim it did. */}
              <Text style={styles.questTitle}>Lihat quest dan reward</Text>
              <Text style={styles.questSub}>Ambil quest untuk mengumpulkan stempel dari transfer</Text>
            </View>
          )}
          <ChevronRight size={18} color={naraColors.navy} />
        </Pressable>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <PrimaryButton label="Kembali ke Beranda" onPress={handleBackToHome} />
        {fromChat ? (
          <Pressable
            onPress={handleBackToChat}
            style={({ pressed }) => [styles.chatLink, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.chatLinkText}>Lanjut ngobrol dengan NARA</Text>
          </Pressable>
        ) : null}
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

const MAX_STAMPS = 10;

/** The running ACTION_COUNT quest whose stamps this debit adds to, if any. */
const SUCCESS_TITLE = {
  TRANSFER: 'Transfer berhasil',
  EWALLET: 'Isi saldo berhasil',
  BILL: 'Pembayaran berhasil',
  QRIS: 'Pembayaran berhasil',
} as const;

// COMPLETED = target reached but not claimed yet, so the stamp card still applies.
function pickStampQuest(quests: QuestItem[] | undefined): QuestItem | undefined {
  return quests?.find(
    (q) =>
      q.questType === 'ACTION_COUNT' &&
      (q.status === 'ACTIVE' || q.status === 'COMPLETED') &&
      (q.targetCount ?? 0) > 0
  );
}

function stampTitle(quest: QuestItem): string {
  return quest.status === 'COMPLETED' ? 'Quest selesai' : 'Stempel quest bertambah';
}

function stampLine(quest: QuestItem): string {
  const left = Math.max(0, (quest.targetCount ?? 0) - (quest.currentCount ?? 0));
  return left > 0 ? `${left} lagi untuk klaim voucher` : 'Voucher siap diklaim';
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
  totalDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.xs,
  },
  refBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.bgSecondary,
  },
  refText: {
    flex: 1,
  },
  refLabel: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  copyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgPrimary,
  },
  questIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tileOrange,
  },
  stampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  stamp: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: naraColors.ivorySand,
  },
  stampOn: {
    borderStyle: 'solid',
    borderColor: colors.naraTileTeal,
    backgroundColor: colors.naraTileTeal,
  },
  stampText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  chatLink: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  chatLinkText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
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
