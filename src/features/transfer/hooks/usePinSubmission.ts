import { useCallback, useState } from 'react';
import type { TransferDraft } from '@/app/navigation/types';
import { ENV } from '@/config/env';
import { chatSuccessText } from '@/features/assistant/utils/chatMessages';
import type { TransferReceiptData } from '@/services/api/types';
import { useAssistantChatStore } from '@/store/assistantChatStore';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { PIN_LENGTH, validatePin } from '@/utils/validators';
import {
  useExecuteAssistantTopupBillMutation,
  useExecuteQrisMutation,
  useExecuteTransferMutation,
} from './useTransferData';
import { isDraftExpired } from '../utils/draftExpiry';
import { describePinError } from '../utils/pinErrorMessages';

interface PinSubmissionOptions {
  draft: TransferDraft;
  /** One key per confirmation session: a retry or double tap cannot debit twice. */
  idempotencyKey: string;
  /** The debit went through (NARA's chat note is already added). */
  onDone: (receipt: TransferReceiptData) => void;
  /** Mock mode keeps the session on PIN lock; the caller leaves the flow instead. */
  onMockLockClosed: () => void;
}

/**
 * The 6-digit PIN step shared by the transfer sheet and the PIN screen: sends the transfer,
 * bill/top-up or QRIS payment once the sixth digit is in, and maps the PIN errors.
 */
export function usePinSubmission({
  draft,
  idempotencyKey,
  onDone,
  onMockLockClosed,
}: PinSubmissionOptions) {
  const setSelectedVoucherId = useUiStore((s) => s.setSelectedVoucherId);
  const executeTransferMutation = useExecuteTransferMutation();
  const executeBillMutation = useExecuteAssistantTopupBillMutation();
  const executeQrisMutation = useExecuteQrisMutation();
  const isSubmitting =
    executeTransferMutation.isPending ||
    executeBillMutation.isPending ||
    executeQrisMutation.isPending;

  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockedMessage, setLockedMessage] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);

  const submitPin = useCallback(
    (enteredPin: string) => {
      if (!validatePin(enteredPin) || isSubmitting) return;
      setErrorMsg(null);
      // The server would reject it anyway; say so before the PIN leaves the device.
      if (isDraftExpired(draft)) {
        setPin('');
        setIsExpired(true);
        return;
      }

      const onSuccess = (receipt: TransferReceiptData) => {
        if (draft.fromChat) {
          useAssistantChatStore
            .getState()
            .appendSuccess(chatSuccessText(draft, receipt), draft.assistantContext?.intentId);
        }
        onDone(receipt);
      };

      const onError = (err: unknown) => {
        // Wrong PIN or server error: empty the dots so the user can type again right away.
        setPin('');
        const { locked, message } = describePinError(err);
        if (locked) {
          setLockedMessage(message);
        } else {
          setErrorMsg(message);
        }
      };

      if (draft.assistantContext?.kind === 'QRIS' && draft.assistantContext.qrisPayload) {
        const qris = draft.assistantContext.qrisPayload;
        executeQrisMutation.mutate(
          {
            idempotencyKey,
            payload: {
              merchantName: qris.merchantName,
              categoryCode: qris.categoryCode,
              categoryName: qris.categoryName,
              sourceAccountId: draft.sourceAccountId,
              amount: qris.originalAmount,
              voucherId: qris.voucherId,
              pin: enteredPin,
            },
          },
          {
            onSuccess: (receipt) => {
              if (qris.voucherId) {
                setSelectedVoucherId(null);
              }
              onSuccess(receipt);
            },
            onError,
          }
        );
        return;
      }

      if (
        draft.assistantContext &&
        draft.assistantContext.kind !== 'TRANSFER' &&
        draft.assistantContext.optionId
      ) {
        executeBillMutation.mutate(
          {
            idempotencyKey,
            payload: {
              intentId: draft.assistantContext.intentId,
              inquiryToken: draft.inquiry.inquiryToken,
              optionId: draft.assistantContext.optionId,
              sourceAccountId: draft.sourceAccountId,
              amount: draft.amount,
              pin: enteredPin,
            },
          },
          { onSuccess, onError }
        );
        return;
      }

      executeTransferMutation.mutate(
        {
          idempotencyKey,
          payload: {
            inquiryToken: draft.inquiry.inquiryToken,
            sourceAccountId: draft.sourceAccountId,
            amount: draft.amount,
            transferMethod: draft.transferMethod,
            purposeCode: draft.purposeCode,
            note: draft.note,
            pin: enteredPin,
          },
        },
        { onSuccess, onError }
      );
    },
    [
      draft,
      executeBillMutation,
      executeQrisMutation,
      executeTransferMutation,
      idempotencyKey,
      isSubmitting,
      onDone,
      setSelectedVoucherId,
    ]
  );

  const clearLocalSession = useAuthStore((s) => s.clearLocalSession);

  const handleCloseLockedSheet = useCallback(() => {
    setLockedMessage(null);
    if (ENV.USE_MOCK_API) {
      onMockLockClosed();
      return;
    }
    // nara-services revokes every session on PIN lock, so the user must log in again.
    void clearLocalSession();
  }, [clearLocalSession, onMockLockClosed]);

  const handleDigit = (digit: string) => {
    if (isSubmitting || lockedMessage || isExpired || pin.length >= PIN_LENGTH) return;
    setErrorMsg(null);
    const next = `${pin}${digit}`;
    setPin(next);
    // Sent from the tap itself, never from a state updater; the dots stay filled while sending.
    if (next.length === PIN_LENGTH) submitPin(next);
  };

  const handleBackspace = () => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  };

  return {
    pin,
    errorMsg,
    lockedMessage,
    isExpired,
    isSubmitting,
    handleDigit,
    handleBackspace,
    handleCloseLockedSheet,
    dismissExpired: () => setIsExpired(false),
  };
}
