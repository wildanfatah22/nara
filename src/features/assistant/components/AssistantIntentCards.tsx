import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Search,
  Share2,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { NaraMascot, PrimaryButton } from '@/components';
import type {
  AccountItem,
  AssistantPayload,
  AssistantRecipientCandidate,
  AssistantTopupBillOption,
  CategoryTransactionItem,
  QuestItem,
  SpendingAnomalyItem,
} from '@/services/api/types';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { formatIDR, formatPercentage } from '@/utils/formatters';
import { mapAssistantPayloadToNara } from '../utils/naraStateMapper';
import { QuestCard } from './QuestCard';

interface AssistantIntentCardsProps {
  payload: AssistantPayload;
  intentId: string;
  isActionBusy?: boolean;
  onConfirmTransfer: (
    transferPayload: Extract<AssistantPayload, { kind: 'TRANSFER_INTENT' }>,
    intentId: string
  ) => void;
  onConfirmTopupBill: (
    billPayload: Extract<AssistantPayload, { kind: 'TOPUP_BILL_INTENT' }>,
    intentId: string
  ) => void;
  onSelectCandidate: (candidate: AssistantRecipientCandidate, amount: number | null) => void;
  onOpenNewRecipient: () => void;
  onSwitchSourceAccount: (account: AccountItem, pendingAmount?: number, targetLabel?: string) => void;
  onSelectTopupOption: (option: AssistantTopupBillOption, requestedAmount: number | null) => void;
  onPressMutationTx: (tx: CategoryTransactionItem) => void;
  onCreateSplitBill: (
    splitPayload: Extract<AssistantPayload, { kind: 'SPLIT_BILL_INTENT' }>,
    intentId: string
  ) => void;
  onSaveRecurring: (
    recurringPayload: Extract<AssistantPayload, { kind: 'RECURRING_INTENT' }>,
    intentId: string
  ) => void;
  onPressAnomalyCategory: (anomaly: SpendingAnomalyItem) => void;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onOpenRewardsWallet: () => void;
  liveQuests?: QuestItem[];
}

function IntentNaraBanner({
  payload,
  fullBody = false,
}: {
  payload: AssistantPayload;
  fullBody?: boolean;
}) {
  const reaction = mapAssistantPayloadToNara(payload);
  return (
    <View style={styles.naraBanner}>
      <NaraMascot
        variant={fullBody ? 'full' : 'head'}
        mood={reaction.mood}
        pose={reaction.pose}
        prop={reaction.prop}
        size={fullBody ? 76 : 42}
        backdrop="ivory"
      />
      <Text style={styles.naraBannerText}>{reaction.captionHint}</Text>
    </View>
  );
}

export function AssistantIntentCards({
  payload,
  intentId,
  isActionBusy = false,
  onConfirmTransfer,
  onConfirmTopupBill,
  onSelectCandidate,
  onOpenNewRecipient,
  onSwitchSourceAccount,
  onSelectTopupOption,
  onPressMutationTx,
  onCreateSplitBill,
  onSaveRecurring,
  onPressAnomalyCategory,
  onAcceptQuest,
  onClaimQuest,
  onOpenRewardsWallet,
  liveQuests,
}: AssistantIntentCardsProps) {
  if (!payload) return null;

  switch (payload.kind) {
    case 'TRANSFER_INTENT': {
      const total = payload.amount + payload.adminFee;
      return (
        <View style={styles.intentCard}>
          <Text style={styles.cardEyebrow}>DRAF TRANSFER SIAP</Text>
          <Text style={styles.cardTitle}>
            {payload.inquiry.recipient.accountHolderName}
          </Text>
          <Text style={styles.cardSub}>
            {payload.inquiry.recipient.bankName} · {payload.inquiry.recipient.accountNumber}
          </Text>

          <View style={styles.divider} />

          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Sumber dana</Text>
            <Text style={styles.kvVal}>{payload.sourceAccount.productName}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Nominal</Text>
            <Text style={styles.kvVal}>{formatIDR(payload.amount)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Biaya BI Fast</Text>
            <Text style={styles.kvVal}>{formatIDR(payload.adminFee)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabelBold}>Total</Text>
            <Text style={styles.kvValBold}>{formatIDR(total)}</Text>
          </View>

          {payload.isExtremeAmount && payload.extremeWarningText ? (
            <View style={styles.warningBox}>
              <NaraMascot
                variant="head"
                mood="concerned"
                size={40}
                backdrop="white"
              />
              <Text style={styles.warningText}>{payload.extremeWarningText}</Text>
            </View>
          ) : null}

          <PrimaryButton
            label="Lanjut ke Konfirmasi"
            onPress={() => onConfirmTransfer(payload, intentId)}
            style={styles.cardCta}
          />
        </View>
      );
    }

    case 'DISAMBIGUATION':
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
        >
          {payload.candidates.map((cand) => (
            <Pressable
              key={cand.id}
              onPress={() => onSelectCandidate(cand, payload.amount)}
              style={({ pressed }) => [styles.candidateCard, pressed && styles.pressed]}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{cand.initials}</Text>
              </View>
              <Text style={styles.candName} numberOfLines={1}>
                {cand.accountHolderName}
              </Text>
              <Text style={styles.candBank}>
                {cand.bankName} · ****{cand.last4Digits}
              </Text>
              <View style={styles.selectPill}>
                <Text style={styles.selectPillText}>Pilih</Text>
                <ArrowRight size={13} color={colors.textPrimary} />
              </View>
            </Pressable>
          ))}
        </ScrollView>
      );

    case 'NOT_FOUND':
      return (
        <View style={styles.intentCard}>
          <IntentNaraBanner payload={payload} />
          <PrimaryButton
            label="Cari Rekening Baru"
            variant="secondary"
            leftIcon={<Search size={16} color={colors.textPrimary} />}
            onPress={onOpenNewRecipient}
          />
        </View>
      );

    case 'INSUFFICIENT_BALANCE':
      return (
        <View style={styles.intentCard}>
          <IntentNaraBanner payload={payload} />
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Dibutuhkan</Text>
            <Text style={styles.kvValBold}>{formatIDR(payload.requiredAmount)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Saldo {payload.currentSource.productName}</Text>
            <Text style={[styles.kvVal, { color: colors.expenseCoral }]}>
              {formatIDR(payload.availableBalance)}
            </Text>
          </View>

          {payload.alternativeSources.length > 0 ? (
            <View style={styles.altList}>
              <Text style={styles.altHeading}>Ganti ke sumber dana lain:</Text>
              {payload.alternativeSources.map((alt) => (
                <Pressable
                  key={alt.id}
                  onPress={() =>
                    onSwitchSourceAccount(alt, payload.pendingTarget?.amount)
                  }
                  style={({ pressed }) => [styles.altBtn, pressed && styles.pressed]}
                >
                  <Wallet size={16} color={colors.textPrimary} />
                  <Text style={styles.altBtnText}>
                    Pakai {alt.productName} ({formatIDR(alt.effectiveBalance)})
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      );

    case 'TOPUP_BILL_INTENT': {
      const total = payload.amount + payload.option.adminFee;
      return (
        <View style={styles.intentCard}>
          <Text style={styles.cardEyebrow}>
            {payload.option.category === 'EWALLET' ? 'TOP-UP KONTEKSTUAL' : 'TAGIHAN KONTEKSTUAL'}
          </Text>
          <Text style={styles.cardTitle}>{payload.option.customerLabel}</Text>
          <Text style={styles.cardSub}>
            {payload.option.providerName} · ID {payload.option.customerId}
          </Text>

          <View style={styles.divider} />

          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Sumber dana</Text>
            <Text style={styles.kvVal}>{payload.sourceAccount.productName}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Nominal</Text>
            <Text style={styles.kvVal}>{formatIDR(payload.amount)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Biaya admin</Text>
            <Text style={styles.kvVal}>{formatIDR(payload.option.adminFee)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabelBold}>Total</Text>
            <Text style={styles.kvValBold}>{formatIDR(total)}</Text>
          </View>

          <PrimaryButton
            label="Lanjut ke Konfirmasi"
            onPress={() => onConfirmTopupBill(payload, intentId)}
            style={styles.cardCta}
          />
        </View>
      );
    }

    case 'TOPUP_BILL_MULTI':
      return (
        <View style={styles.multiList}>
          {payload.options.map((opt) => (
            <Pressable
              key={opt.id}
              onPress={() => onSelectTopupOption(opt, payload.requestedAmount)}
              style={({ pressed }) => [styles.multiCard, pressed && styles.pressed]}
            >
              <View style={styles.multiLeft}>
                <Text style={styles.cardTitle}>{opt.customerLabel}</Text>
                <Text style={styles.cardSub}>
                  ID {opt.customerId}
                  {opt.billAmount ? ` · Tagihan ${formatIDR(opt.billAmount)}` : ''}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </Pressable>
          ))}
        </View>
      );

    case 'MUTATION_QUERY':
      return (
        <View style={styles.intentCard}>
          <Text style={styles.cardEyebrow}>ANALISIS MUTASI DETERMINISTIK</Text>
          <Text style={styles.mutationTotal}>{formatIDR(payload.totalAmount)}</Text>
          <Text style={styles.cardSub}>
            {payload.categoryLabel} · {payload.periodLabel} ({payload.transactionCount} transaksi)
          </Text>

          {payload.topTransactions.length > 0 ? (
            <View style={styles.txList}>
              <Text style={styles.txHeader}>Transaksi terbesar:</Text>
              {payload.topTransactions.map((tx) => (
                <Pressable
                  key={tx.id}
                  onPress={() => onPressMutationTx(tx)}
                  style={({ pressed }) => [styles.txRow, pressed && styles.pressed]}
                >
                  <View style={styles.txLeft}>
                    <Text style={styles.txTitle} numberOfLines={1}>
                      {tx.subtitle}
                    </Text>
                    <Text style={styles.txDate}>
                      {tx.dateLabel} · {tx.title}
                    </Text>
                  </View>
                  <View style={styles.txRight}>
                    <Text style={styles.txAmount}>{formatIDR(tx.amount)}</Text>
                    <ChevronRight size={14} color={colors.textSecondary} />
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      );

    case 'SPLIT_BILL_INTENT':
      return (
        <View style={styles.intentCard}>
          <Text style={styles.cardEyebrow}>SPLIT BILL OTOMATIS</Text>
          <Text style={styles.cardTitle}>{payload.merchantName}</Text>
          <Text style={styles.cardSub}>
            {payload.transactionDateLabel} · Total {formatIDR(payload.totalAmount)}
          </Text>

          <View style={styles.divider} />

          <View style={styles.splitList}>
            {payload.participants.map((part) => (
              <View key={part.id} style={styles.splitRow}>
                <View style={[styles.avatar, part.isSelf && styles.selfAvatar]}>
                  <Text style={styles.avatarText}>{part.initials}</Text>
                </View>
                <View style={styles.splitInfo}>
                  <Text style={styles.splitName}>{part.name}</Text>
                  {part.bankName ? (
                    <Text style={styles.cardSub}>{part.bankName}</Text>
                  ) : null}
                </View>
                <Text style={styles.splitShare}>{formatIDR(part.shareAmount)}</Text>
              </View>
            ))}
          </View>

          <PrimaryButton
            label="Kirim & Bagikan Split Bill"
            disabled={isActionBusy}
            leftIcon={<Share2 size={16} color={colors.textPrimary} />}
            onPress={() => onCreateSplitBill(payload, intentId)}
            style={styles.cardCta}
          />
        </View>
      );

    case 'RECURRING_INTENT': {
      const d = payload.draftSchedule;
      return (
        <View style={styles.intentCard}>
          <View style={styles.eyebrowRow}>
            <CalendarClock size={14} color={colors.brandOrangeDark} />
            <Text style={styles.cardEyebrow}>JADWAL RUTIN (PENDING APPROVAL)</Text>
          </View>
          <Text style={styles.cardTitle}>{d.title}</Text>
          <Text style={styles.cardSub}>
            {d.recipientName} · {d.bankName} ({d.accountNumber})
          </Text>

          <View style={styles.divider} />

          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Nominal</Text>
            <Text style={styles.kvValBold}>{formatIDR(d.amount)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Frekuensi</Text>
            <Text style={styles.kvVal}>{d.scheduleLabel}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Jatuh tempo berikutnya</Text>
            <Text style={styles.kvVal}>{d.nextDueDateLabel}</Text>
          </View>

          <PrimaryButton
            label="Simpan Jadwal Rutin"
            disabled={isActionBusy}
            onPress={() => onSaveRecurring(payload, intentId)}
            style={styles.cardCta}
          />
        </View>
      );
    }

    case 'SPENDING_ANOMALY': {
      const questsToRender = (payload.suggestedQuests ?? []).map(
        (sq) => liveQuests?.find((lq) => lq.id === sq.id) ?? sq
      );
      return (
        <View style={styles.multiList}>
          <View style={styles.intentCard}>
            <IntentNaraBanner payload={payload} fullBody />
            <View style={styles.eyebrowRow}>
              <TrendingUp size={14} color={colors.expenseCoral} />
              <Text style={[styles.cardEyebrow, { color: colors.expenseCoral }]}>
                DETEKSI ANOMALI PENGELUARAN
              </Text>
            </View>

            <View style={styles.kvRow}>
              <Text style={styles.cardSub}>
                {payload.periodLabel} vs {payload.baselineLabel}
              </Text>
              <View style={styles.spikeBadge}>
                <Text style={styles.spikeBadgeText}>
                  +{formatPercentage(payload.overallIncreasePct)}
                </Text>
              </View>
            </View>

            <View style={styles.anomalyList}>
              {payload.anomalies.map((anom) => (
                <Pressable
                  key={anom.categoryCode}
                  onPress={() => onPressAnomalyCategory(anom)}
                  style={({ pressed }) => [styles.anomalyRow, pressed && styles.pressed]}
                >
                  <View style={styles.anomalyLeft}>
                    <View style={styles.anomalyHeader}>
                      <Text style={styles.cardTitle}>{anom.categoryName}</Text>
                      <View style={styles.spikeBadge}>
                        <Text style={styles.spikeBadgeText}>
                          +{formatPercentage(anom.increasePercentage)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.cardSub}>
                      Saat ini {formatIDR(anom.currentAmount)} · Rata-rata{' '}
                      {formatIDR(anom.baselineAverage)}
                    </Text>
                    <Text style={styles.deltaText}>
                      Selisih +{formatIDR(anom.deltaAmount)}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={colors.textSecondary} />
                </Pressable>
              ))}
            </View>
          </View>

          {questsToRender.map((q) => (
            <QuestCard
              key={q.id}
              quest={q}
              isBusy={isActionBusy}
              onAccept={onAcceptQuest}
              onClaim={onClaimQuest}
            />
          ))}
        </View>
      );
    }

    case 'QUEST_PROGRESS': {
      const questsToRender = liveQuests ?? payload.quests;
      return (
        <View style={styles.multiList}>
          <View style={styles.intentCard}>
            <IntentNaraBanner payload={payload} fullBody />
          </View>
          {questsToRender.map((q) => (
            <QuestCard
              key={q.id}
              quest={q}
              isBusy={isActionBusy}
              onAccept={onAcceptQuest}
              onClaim={onClaimQuest}
            />
          ))}

          <PrimaryButton
            label={`Dompet Badge (${payload.unlockedBadgeCount}) & Voucher (${payload.availableVoucherCount})`}
            variant="secondary"
            onPress={onOpenRewardsWallet}
          />
        </View>
      );
    }

    default:
      return null;
  }
}

const styles = StyleSheet.create({
  intentCard: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    gap: spacing.xs + 2,
    marginTop: spacing.xs,
  },
  cardEyebrow: {
    ...typography.micro,
    color: colors.brandOrangeDark,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cardTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  cardSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.bgSecondary,
    marginVertical: spacing.xs,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  kvLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  kvVal: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  kvLabelBold: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  kvValBold: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: '#FFF1F0',
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    marginTop: spacing.xs,
  },
  warningText: {
    ...typography.caption,
    color: colors.expenseCoral,
    flex: 1,
    lineHeight: 17,
  },
  cardCta: {
    marginTop: spacing.sm,
    height: 44,
  },
  carousel: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  candidateCard: {
    width: 178,
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    gap: spacing.xs,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.infoMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.captionMedium,
    color: '#1E7A6D',
    fontWeight: '700',
  },
  candName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  candBank: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  selectPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandTeal,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
  },
  selectPillText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  altList: {
    marginTop: spacing.sm,
    gap: spacing.xs + 2,
  },
  altHeading: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  altBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.infoMint,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
  },
  altBtnText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  multiList: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  multiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
  },
  multiLeft: {
    flex: 1,
    gap: 2,
  },
  mutationTotal: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  txList: {
    marginTop: spacing.sm,
    gap: spacing.xs + 2,
  },
  txHeader: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
    gap: spacing.sm,
  },
  txLeft: {
    flex: 1,
    gap: 1,
  },
  txTitle: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  txDate: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  txRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  txAmount: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  splitList: {
    gap: spacing.sm,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  selfAvatar: {
    backgroundColor: colors.brandLime,
  },
  splitInfo: {
    flex: 1,
    gap: 1,
  },
  splitName: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  splitShare: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  anomalyList: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  anomalyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  anomalyLeft: {
    flex: 1,
    gap: 2,
  },
  anomalyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  spikeBadge: {
    backgroundColor: '#FFF1F0',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  spikeBadgeText: {
    ...typography.micro,
    color: colors.expenseCoral,
    fontWeight: '700',
  },
  deltaText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  naraBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: naraColors.ivory,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
  },
  naraBannerText: {
    ...typography.captionMedium,
    color: naraColors.navy,
    flex: 1,
  },
});
