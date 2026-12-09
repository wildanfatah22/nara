import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CalendarClock, ChevronRight, Share2, TrendingUp } from 'lucide-react-native';
import { PrimaryButton } from '@/components';
import type {
  AssistantPayload,
  CategoryTransactionItem,
  QuestItem,
  SpendingAnomalyItem,
} from '@/services/api/types';
import { colors } from '@/theme';
import { formatIDR, formatPercentage } from '@/utils/formatters';
import { QuestCard } from '../QuestCard';
import {
  describeAnomaly,
  describeAssistantCard,
  describeMutationTransaction,
} from '../../utils/chatAccessibility';
import { IntentNaraBanner, intentCardStyles as styles } from './intentCardStyles';

export function MutationQueryCard({
  payload,
  onPressMutationTx,
}: {
  payload: Extract<AssistantPayload, { kind: 'MUTATION_QUERY' }>;
  onPressMutationTx: (tx: CategoryTransactionItem) => void;
}) {
  return (
    <View style={styles.intentCard}>
      <View
        style={styles.summaryGroup}
        accessible
        accessibilityLabel={describeAssistantCard(payload) ?? undefined}
      >
        <Text style={styles.cardEyebrow}>ANALISIS MUTASI DETERMINISTIK</Text>
        <Text style={styles.mutationTotal}>{formatIDR(payload.totalAmount)}</Text>
        <Text style={styles.cardSub}>
          {payload.categoryLabel} · {payload.periodLabel} ({payload.transactionCount} transaksi)
        </Text>
      </View>

      {payload.topTransactions.length > 0 ? (
        <View style={styles.txList}>
          <Text style={styles.txHeader}>Transaksi terbesar:</Text>
          {payload.topTransactions.map((tx) => (
            <Pressable
              key={tx.id}
              onPress={() => onPressMutationTx(tx)}
              style={({ pressed }) => [styles.txRow, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={describeMutationTransaction(tx)}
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
}

export function SplitBillIntentCard({
  payload,
  intentId,
  isActionBusy,
  onCreateSplitBill,
}: {
  payload: Extract<AssistantPayload, { kind: 'SPLIT_BILL_INTENT' }>;
  intentId: string;
  isActionBusy: boolean;
  onCreateSplitBill: (
    splitPayload: Extract<AssistantPayload, { kind: 'SPLIT_BILL_INTENT' }>,
    intentId: string
  ) => void;
}) {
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
              {part.bankName ? <Text style={styles.cardSub}>{part.bankName}</Text> : null}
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
}

export function RecurringIntentCard({
  payload,
  intentId,
  isActionBusy,
  onSaveRecurring,
}: {
  payload: Extract<AssistantPayload, { kind: 'RECURRING_INTENT' }>;
  intentId: string;
  isActionBusy: boolean;
  onSaveRecurring: (
    recurringPayload: Extract<AssistantPayload, { kind: 'RECURRING_INTENT' }>,
    intentId: string
  ) => void;
}) {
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

export function SpendingAnomalyCardList({
  payload,
  liveQuests,
  isActionBusy,
  onPressAnomalyCategory,
  onAcceptQuest,
  onClaimQuest,
}: {
  payload: Extract<AssistantPayload, { kind: 'SPENDING_ANOMALY' }>;
  liveQuests?: QuestItem[];
  isActionBusy: boolean;
  onPressAnomalyCategory: (anomaly: SpendingAnomalyItem) => void;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
}) {
  const questsToRender = (payload.suggestedQuests ?? []).map(
    (sq) => liveQuests?.find((lq) => lq.id === sq.id) ?? sq
  );
  return (
    <View style={styles.multiList}>
      <View style={styles.intentCard}>
        <IntentNaraBanner payload={payload} fullBody />
        <View
          style={styles.summaryGroup}
          accessible
          accessibilityLabel={describeAssistantCard(payload) ?? undefined}
        >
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
        </View>

        <View style={styles.anomalyList}>
          {payload.anomalies.map((anom) => (
            <Pressable
              key={anom.categoryCode}
              onPress={() => onPressAnomalyCategory(anom)}
              style={({ pressed }) => [styles.anomalyRow, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={describeAnomaly(anom)}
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
                <Text style={styles.deltaText}>Selisih +{formatIDR(anom.deltaAmount)}</Text>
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

export function QuestProgressCardList({
  payload,
  liveQuests,
  isActionBusy,
  onAcceptQuest,
  onClaimQuest,
  onOpenRewardsWallet,
}: {
  payload: Extract<AssistantPayload, { kind: 'QUEST_PROGRESS' }>;
  liveQuests?: QuestItem[];
  isActionBusy: boolean;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onOpenRewardsWallet: () => void;
}) {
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
