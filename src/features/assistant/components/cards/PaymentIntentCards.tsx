import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ArrowRight, ChevronRight, Search, Wallet } from 'lucide-react-native';
import { NaraMascot, PrimaryButton } from '@/components';
import type {
  AccountItem,
  AssistantPayload,
  AssistantRecipientCandidate,
  AssistantTopupBillOption,
} from '@/services/api/types';
import { colors } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import {
  describeAlternativeSource,
  describeAssistantCard,
  describeRecipientCandidate,
  describeTopupOption,
} from '../../utils/chatAccessibility';
import { IntentNaraBanner, intentCardStyles as styles } from './intentCardStyles';

export function TransferDraftCard({
  payload,
  intentId,
  onConfirmTransfer,
}: {
  payload: Extract<AssistantPayload, { kind: 'TRANSFER_INTENT' }>;
  intentId: string;
  onConfirmTransfer: (
    p: Extract<AssistantPayload, { kind: 'TRANSFER_INTENT' }>,
    intentId: string
  ) => void;
}) {
  const total = payload.amount + payload.adminFee;
  return (
    <View style={styles.intentCard}>
      <View
        style={styles.summaryGroup}
        accessible
        accessibilityLabel={describeAssistantCard(payload) ?? undefined}
      >
        <Text style={styles.cardEyebrow}>DRAF TRANSFER SIAP</Text>
        <Text style={styles.cardTitle}>{payload.inquiry.recipient.accountHolderName}</Text>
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
      </View>

      {payload.isExtremeAmount && payload.extremeWarningText ? (
        <View style={styles.warningBox}>
          <NaraMascot variant="head" mood="concerned" size={40} backdrop="white" />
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

export function DisambiguationCarousel({
  payload,
  onSelectCandidate,
}: {
  payload: Extract<AssistantPayload, { kind: 'DISAMBIGUATION' }>;
  onSelectCandidate: (candidate: AssistantRecipientCandidate, amount: number | null) => void;
}) {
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
          accessibilityRole="button"
          accessibilityLabel={describeRecipientCandidate(cand)}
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
}

export function NotFoundRecipientCard({
  payload,
  onOpenNewRecipient,
}: {
  payload: Extract<AssistantPayload, { kind: 'NOT_FOUND' }>;
  onOpenNewRecipient: () => void;
}) {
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
}

export function InsufficientBalanceCard({
  payload,
  onSwitchSourceAccount,
}: {
  payload: Extract<AssistantPayload, { kind: 'INSUFFICIENT_BALANCE' }>;
  onSwitchSourceAccount: (
    account: AccountItem,
    pendingAmount?: number,
    targetLabel?: string
  ) => void;
}) {
  return (
    <View style={styles.intentCard}>
      <View
        style={styles.summaryGroup}
        accessible
        accessibilityLabel={describeAssistantCard(payload) ?? undefined}
      >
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
      </View>

      {payload.alternativeSources.length > 0 ? (
        <View style={styles.altList}>
          <Text style={styles.altHeading}>Ganti ke sumber dana lain:</Text>
          {payload.alternativeSources.map((alt) => (
            <Pressable
              key={alt.id}
              onPress={() => onSwitchSourceAccount(alt, payload.pendingTarget?.amount)}
              style={({ pressed }) => [styles.altBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={describeAlternativeSource(alt)}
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
}

export function TopupBillCard({
  payload,
  intentId,
  onConfirmTopupBill,
}: {
  payload: Extract<AssistantPayload, { kind: 'TOPUP_BILL_INTENT' }>;
  intentId: string;
  onConfirmTopupBill: (
    billPayload: Extract<AssistantPayload, { kind: 'TOPUP_BILL_INTENT' }>,
    intentId: string
  ) => void;
}) {
  const total = payload.amount + payload.option.adminFee;
  return (
    <View style={styles.intentCard}>
      <View
        style={styles.summaryGroup}
        accessible
        accessibilityLabel={describeAssistantCard(payload) ?? undefined}
      >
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
      </View>

      <PrimaryButton
        label="Lanjut ke Konfirmasi"
        onPress={() => onConfirmTopupBill(payload, intentId)}
        style={styles.cardCta}
      />
    </View>
  );
}

export function TopupBillMultiCard({
  payload,
  onSelectTopupOption,
}: {
  payload: Extract<AssistantPayload, { kind: 'TOPUP_BILL_MULTI' }>;
  onSelectTopupOption: (option: AssistantTopupBillOption, requestedAmount: number | null) => void;
}) {
  return (
    <View style={styles.multiList}>
      {payload.options.map((opt) => (
        <Pressable
          key={opt.id}
          onPress={() => onSelectTopupOption(opt, payload.requestedAmount)}
          style={({ pressed }) => [styles.multiCard, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={describeTopupOption(opt)}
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
}
