import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import type { RecurringScheduleItem } from '@/services/api/types';
import {
  draftFromAssistantTransfer,
  draftFromTopupBill,
} from '@/features/transfer/utils/transferDraftBuilders';
import type { AssistantIntentCardsProps } from '../components/AssistantIntentCards';
import type { SendMessageOptions } from './useAssistantChat';
import { useRecurringActions } from './useRecurringSchedules';
import { useRewardsActions } from './useRewards';
import { useCreateSplitBill } from './useSplitBill';
import type { NaraFollowUpChip } from '../utils/naraCompanionHelpers';
import { resolveShortcutTarget } from '../utils/menuShortcuts';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

/** Callbacks handed to every assistant card (everything except the per-message data). */
export type AssistantCardActions = Omit<
  AssistantIntentCardsProps,
  'payload' | 'intentId' | 'isActionBusy' | 'liveQuests'
>;

interface UseAssistantCardActionsParams {
  sendMessage: (text: string, options?: SendMessageOptions) => void;
  /** Last text the user sent, used to re-run a command with another source account. */
  lastUserCommand: string;
}

/**
 * Everything the chat's action cards and follow-up chips can do: navigate to the PIN flow,
 * re-ask the assistant, or call quest/split-bill/recurring actions. Handlers are stable so
 * memoized chat bubbles don't re-render on every keystroke.
 */
export function useAssistantCardActions({
  sendMessage,
  lastUserCommand,
}: UseAssistantCardActionsParams) {
  const navigation = useNavigation<Navigation>();
  const { acceptQuest, claimQuestReward, isQuestActionPending } = useRewardsActions();
  const { createRecurring, deleteRecurring, prepareRecurringExecution, isRecurringActionPending } =
    useRecurringActions();
  const { mutate: createSplitBill, isPending: isSplitBillPending } = useCreateSplitBill();

  // Read through a ref so the handlers below don't change identity on every message.
  const lastUserCommandRef = useRef(lastUserCommand);
  useEffect(() => {
    lastUserCommandRef.current = lastUserCommand;
  }, [lastUserCommand]);

  const cardActions = useMemo<AssistantCardActions>(
    () => ({
      onConfirmTransfer: (payload, intentId) =>
        navigation.navigate('TransferConfirm', {
          draft: { ...draftFromAssistantTransfer(payload, { intentId }), fromChat: true },
        }),
      // E-wallet top-ups share the form's Konfirmasi top-up; bills keep the payment confirmation.
      onConfirmTopupBill: (payload, intentId, issuedAt) =>
        navigation.navigate(
          payload.option.category === 'EWALLET' ? 'TopupConfirm' : 'TransferConfirm',
          {
            draft: { ...draftFromTopupBill(payload, intentId, issuedAt), fromChat: true },
          }
        ),
      onSelectCandidate: (candidate, amount) => {
        const amountText = amount ? ` ${amount}` : '';
        sendMessage(`Transfer ke ${candidate.accountHolderName}${amountText}`, {
          displayUserText: `Pilih ${candidate.accountHolderName} (${candidate.bankName})`,
        });
      },
      onOpenNewRecipient: () => navigation.navigate('NewRecipient'),
      onLinkEwallet: (providerCode, providerName) =>
        navigation.navigate('EwalletLink', { providerCode, providerName }),
      onSwitchSourceAccount: (account) => {
        const command = lastUserCommandRef.current;
        if (!command) return;
        sendMessage(command, {
          preferredSourceAccountId: account.id,
          displayUserText: `Ganti sumber dana ke ${account.productName}`,
        });
      },
      onSelectTopupOption: (option, requestedAmount) => {
        const amountPart = option.billAmount ?? requestedAmount ?? '';
        sendMessage(`Bayar ${option.providerName} ${amountPart}`.trim(), {
          selectedOptionId: option.id,
          displayUserText: `Pilih ${option.customerLabel}`,
        });
      },
      onPressMutationTx: (tx) =>
        navigation.navigate('CategoryTransactions', {
          categoryCode: tx.categoryCode,
          categoryName: tx.categoryName,
          type: tx.type,
          period: tx.period,
        }),
      onCreateSplitBill: (payload, intentId) =>
        createSplitBill({
          intentId,
          merchantName: payload.merchantName,
          totalAmount: payload.totalAmount,
          participants: payload.participants,
        }),
      onSaveRecurring: (payload, intentId) =>
        createRecurring({ intentId, ...payload.draftSchedule }),
      onPressAnomalyCategory: (anomaly) =>
        navigation.navigate('CategoryTransactions', {
          categoryCode: anomaly.categoryCode,
          categoryName: anomaly.categoryName,
          type: 'EXPENSE',
          period: anomaly.period,
        }),
      onAcceptQuest: acceptQuest,
      onClaimQuest: claimQuestReward,
      onOpenRewardsWallet: () => navigation.navigate('RewardsWallet'),
      onOpenShortcut: (shortcutId) => {
        const target = resolveShortcutTarget(shortcutId);
        if (!target) return;
        if (target.route === 'AllAccounts') {
          navigation.navigate('AllAccounts', target.params);
        } else {
          navigation.navigate(target.route);
        }
      },
    }),
    [acceptQuest, claimQuestReward, createRecurring, createSplitBill, navigation, sendMessage]
  );

  const handleFollowUpChip = useCallback(
    (chip: NaraFollowUpChip) => {
      if (chip.target === 'REWARDS') {
        navigation.navigate('RewardsWallet');
      } else if (chip.target === 'WRAPPED') {
        navigation.navigate('WondrWrapped');
      } else if (chip.prompt) {
        sendMessage(chip.prompt, { source: 'QUICK_PROMPT' });
      }
    },
    [navigation, sendMessage]
  );

  /** Prepares a saved schedule server-side, then opens the confirm screen. */
  const runRecurringSchedule = useCallback(
    (schedule: RecurringScheduleItem) =>
      prepareRecurringExecution(schedule.id, {
        onSuccess: (payload) =>
          navigation.navigate('TransferConfirm', {
            draft: {
              ...draftFromAssistantTransfer(payload, { note: schedule.title }),
              fromChat: true,
            },
          }),
      }),
    [navigation, prepareRecurringExecution]
  );

  return {
    cardActions,
    handleFollowUpChip,
    runRecurringSchedule,
    deleteRecurring,
    createSplitBill,
    isActionBusy: isQuestActionPending || isRecurringActionPending || isSplitBillPending,
  };
}
