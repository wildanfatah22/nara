import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ArrowRight, ChevronRight, Link2, Search, Wallet } from 'lucide-react-native';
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
import { INQUIRY_TTL_MS } from '@/features/transfer/utils/transferDraftBuilders';
import { DraftSlip } from './DraftSlip';
import { IntentNaraBanner, intentCardStyles as styles } from './intentCardStyles';

export function TransferDraftCard({
  payload,
  intentId,
  isDone,
  onConfirmTransfer,
}: {
  payload: Extract<AssistantPayload, { kind: 'TRANSFER_INTENT' }>;
  intentId: string;
  isDone?: boolean;
  onConfirmTransfer: (
    p: Extract<AssistantPayload, { kind: 'TRANSFER_INTENT' }>,
    intentId: string
  ) => void;
}) {
  const { recipient } = payload.inquiry;
  const total = payload.amount + payload.adminFee;
  return (
    <DraftSlip
      heading="Draf transfer siap"
      headingNote="Cek dulu, transfer baru jalan setelah PIN."
      doneHeading="Transfer selesai"
      isDone={isDone}
      expiresAt={Date.parse(payload.inquiry.expiresAt)}
      title={recipient.accountHolderName}
      subtitle={`${recipient.bankName} ${recipient.accountNumber}`}
      amount={formatIDR(payload.amount)}
      rows={[
        { label: 'Dari rekening', value: payload.sourceAccount.productName },
        { label: 'Biaya transfer', value: formatIDR(payload.adminFee) },
        { label: 'Total dipotong', value: formatIDR(total), emphasis: true },
      ]}
      accessibilityLabel={describeAssistantCard(payload) ?? undefined}
      notice={
        payload.isExtremeAmount && payload.extremeWarningText ? (
          <View style={styles.warningBox}>
            <NaraMascot variant="head" mood="concerned" size={36} backdrop="white" />
            <Text style={styles.warningText}>{payload.extremeWarningText}</Text>
          </View>
        ) : null
      }
      ctaLabel="Lanjut ke Konfirmasi"
      onPressCta={() => onConfirmTransfer(payload, intentId)}
    />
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
            {cand.bankName} ****{cand.last4Digits}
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
  onLinkEwallet,
}: {
  payload: Extract<AssistantPayload, { kind: 'NOT_FOUND' }>;
  onOpenNewRecipient: () => void;
  onLinkEwallet: (providerCode: string, providerName?: string) => void;
}) {
  const { ewalletProviderCode, ewalletProviderName } = payload;

  return (
    <View style={styles.intentCard}>
      <IntentNaraBanner payload={payload} />
      {ewalletProviderCode ? (
        <PrimaryButton
          label={`Sambungin ${ewalletProviderName ?? ewalletProviderCode}`}
          variant="secondary"
          leftIcon={<Link2 size={16} color={colors.textPrimary} />}
          onPress={() => onLinkEwallet(ewalletProviderCode, ewalletProviderName ?? undefined)}
        />
      ) : (
        <PrimaryButton
          label="Tambah penerima baru"
          variant="secondary"
          leftIcon={<Search size={16} color={colors.textPrimary} />}
          onPress={onOpenNewRecipient}
        />
      )}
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
          <Text style={styles.altHeading}>Pakai rekening lain</Text>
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
  issuedAt,
  isDone,
  onConfirmTopupBill,
}: {
  payload: Extract<AssistantPayload, { kind: 'TOPUP_BILL_INTENT' }>;
  intentId: string;
  /** When NARA made the draft; its token dies INQUIRY_TTL_MS later. */
  issuedAt?: number;
  isDone?: boolean;
  onConfirmTopupBill: (
    billPayload: Extract<AssistantPayload, { kind: 'TOPUP_BILL_INTENT' }>,
    intentId: string,
    issuedAt?: number
  ) => void;
}) {
  const { option } = payload;
  const total = payload.amount + option.adminFee;
  return (
    <DraftSlip
      heading={option.category === 'EWALLET' ? 'Draf top-up siap' : 'Draf pembayaran siap'}
      headingNote={
        option.category === 'EWALLET'
          ? 'Cek dulu, saldo baru terisi setelah PIN.'
          : 'Cek dulu, tagihan baru dibayar setelah PIN.'
      }
      doneHeading={option.category === 'EWALLET' ? 'Top-up selesai' : 'Pembayaran selesai'}
      isDone={isDone}
      expiresAt={issuedAt === undefined ? undefined : issuedAt + INQUIRY_TTL_MS}
      title={option.customerLabel}
      subtitle={`${option.providerName}, ID ${option.customerId}`}
      amount={formatIDR(payload.amount)}
      rows={[
        { label: 'Dari rekening', value: payload.sourceAccount.productName },
        { label: 'Biaya admin', value: formatIDR(option.adminFee) },
        { label: 'Total dipotong', value: formatIDR(total), emphasis: true },
      ]}
      accessibilityLabel={describeAssistantCard(payload) ?? undefined}
      ctaLabel="Lanjut ke Konfirmasi"
      onPressCta={() => onConfirmTopupBill(payload, intentId, issuedAt)}
    />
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
              {opt.billAmount ? `, tagihan ${formatIDR(opt.billAmount)}` : ''}
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>
      ))}
    </View>
  );
}
