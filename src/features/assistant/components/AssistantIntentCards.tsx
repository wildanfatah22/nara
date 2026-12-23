import React, { memo } from 'react';
import type {
  AccountItem,
  AssistantPayload,
  AssistantRecipientCandidate,
  AssistantTopupBillOption,
  CategoryTransactionItem,
  QuestItem,
  SpendingAnomalyItem,
} from '@/services/api/types';
import {
  MutationQueryCard,
  QuestProgressCardList,
  RecurringIntentCard,
  SpendingAnomalyCardList,
  SplitBillIntentCard,
} from './cards/AnalyticsIntentCards';
import {
  DisambiguationCarousel,
  InsufficientBalanceCard,
  NotFoundRecipientCard,
  TopupBillCard,
  TopupBillMultiCard,
  TransferDraftCard,
} from './cards/PaymentIntentCards';
import { MenuShortcutCard } from './cards/MenuShortcutCard';

export interface AssistantIntentCardsProps {
  payload: AssistantPayload;
  intentId: string;
  /** When the reply arrived (ms); top-up/bill drafts expire INQUIRY_TTL_MS after it. */
  issuedAt?: number;
  /** The draft in this reply was executed. */
  isDraftDone?: boolean;
  isActionBusy?: boolean;
  onConfirmTransfer: (
    transferPayload: Extract<AssistantPayload, { kind: 'TRANSFER_INTENT' }>,
    intentId: string
  ) => void;
  onConfirmTopupBill: (
    billPayload: Extract<AssistantPayload, { kind: 'TOPUP_BILL_INTENT' }>,
    intentId: string,
    issuedAt?: number
  ) => void;
  onSelectCandidate: (candidate: AssistantRecipientCandidate, amount: number | null) => void;
  onOpenNewRecipient: () => void;
  /** NARA could not find a linked e-wallet: open the link flow for that provider. */
  onLinkEwallet: (providerCode: string, providerName?: string) => void;
  onSwitchSourceAccount: (
    account: AccountItem,
    pendingAmount?: number,
    targetLabel?: string
  ) => void;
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
  onOpenShortcut: (shortcutId: string) => void;
  liveQuests?: QuestItem[];
}

export const AssistantIntentCards = memo(function AssistantIntentCards({
  payload,
  intentId,
  issuedAt,
  isDraftDone,
  isActionBusy = false,
  onConfirmTransfer,
  onConfirmTopupBill,
  onSelectCandidate,
  onOpenNewRecipient,
  onLinkEwallet,
  onSwitchSourceAccount,
  onSelectTopupOption,
  onPressMutationTx,
  onCreateSplitBill,
  onSaveRecurring,
  onPressAnomalyCategory,
  onAcceptQuest,
  onClaimQuest,
  onOpenRewardsWallet,
  onOpenShortcut,
  liveQuests,
}: AssistantIntentCardsProps) {
  if (!payload) return null;

  switch (payload.kind) {
    case 'TRANSFER_INTENT':
      return (
        <TransferDraftCard
          payload={payload}
          intentId={intentId}
          isDone={isDraftDone}
          onConfirmTransfer={onConfirmTransfer}
        />
      );
    case 'DISAMBIGUATION':
      return <DisambiguationCarousel payload={payload} onSelectCandidate={onSelectCandidate} />;
    case 'NOT_FOUND':
      return (
        <NotFoundRecipientCard
          payload={payload}
          onOpenNewRecipient={onOpenNewRecipient}
          onLinkEwallet={onLinkEwallet}
        />
      );
    case 'INSUFFICIENT_BALANCE':
      return (
        <InsufficientBalanceCard payload={payload} onSwitchSourceAccount={onSwitchSourceAccount} />
      );
    case 'TOPUP_BILL_INTENT':
      return (
        <TopupBillCard
          payload={payload}
          intentId={intentId}
          issuedAt={issuedAt}
          isDone={isDraftDone}
          onConfirmTopupBill={onConfirmTopupBill}
        />
      );
    case 'TOPUP_BILL_MULTI':
      return <TopupBillMultiCard payload={payload} onSelectTopupOption={onSelectTopupOption} />;
    case 'MUTATION_QUERY':
      return <MutationQueryCard payload={payload} onPressMutationTx={onPressMutationTx} />;
    case 'SPLIT_BILL_INTENT':
      return (
        <SplitBillIntentCard
          payload={payload}
          intentId={intentId}
          isActionBusy={isActionBusy}
          onCreateSplitBill={onCreateSplitBill}
        />
      );
    case 'RECURRING_INTENT':
      return (
        <RecurringIntentCard
          payload={payload}
          intentId={intentId}
          isActionBusy={isActionBusy}
          onSaveRecurring={onSaveRecurring}
        />
      );
    case 'SPENDING_ANOMALY':
      return (
        <SpendingAnomalyCardList
          payload={payload}
          liveQuests={liveQuests}
          isActionBusy={isActionBusy}
          onPressAnomalyCategory={onPressAnomalyCategory}
          onAcceptQuest={onAcceptQuest}
          onClaimQuest={onClaimQuest}
        />
      );
    case 'QUEST_PROGRESS':
      return (
        <QuestProgressCardList
          payload={payload}
          liveQuests={liveQuests}
          isActionBusy={isActionBusy}
          onAcceptQuest={onAcceptQuest}
          onClaimQuest={onClaimQuest}
          onOpenRewardsWallet={onOpenRewardsWallet}
        />
      );
    case 'NAVIGATION':
      return <MenuShortcutCard payload={payload} onOpenShortcut={onOpenShortcut} />;
    default:
      return null;
  }
});
