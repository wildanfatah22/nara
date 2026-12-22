import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, CustomNumpad, MaintenanceBottomSheet, ScreenHeader } from '@/components';
import { ENV } from '@/config/env';
import type { TransferReceiptData } from '@/services/api/types';
import { chatSuccessText } from '@/features/assistant/utils/chatMessages';
import { useAssistantChatStore } from '@/store/assistantChatStore';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { PIN_LENGTH, validatePin } from '@/utils/validators';
import { useScreenCaptureGuard } from '@/hooks/useScreenCaptureGuard';
import {
  useExecuteAssistantTopupBillMutation,
  useExecuteQrisMutation,
  useExecuteTransferMutation,
} from '../hooks/useTransferData';
import { DraftExpiredSheet } from '../components/DraftExpiredSheet';
import { isDraftExpired } from '../utils/draftExpiry';
import { describePinError } from '../utils/pinErrorMessages';

type Props = NativeStackScreenProps<RootStackParamList, 'PinVerification'>;

export function PinVerificationScreen({ navigation, route }: Props) {
  // FLAG_SECURE / iOS capture guard, gated by FEATURES.screenCaptureGuard.
  useScreenCaptureGuard();

  const { draft, idempotencyKey } = route.params;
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
      setPin('');
      // The server would reject it anyway; say so before the PIN leaves the device.
      if (isDraftExpired(draft)) {
        setIsExpired(true);
        return;
      }

      const onSuccess = (receipt: TransferReceiptData) => {
        if (draft.fromChat) {
          useAssistantChatStore
            .getState()
            .appendSuccess(chatSuccessText(draft, receipt), draft.assistantContext?.intentId);
        }
        navigation.replace('TransferSuccess', {
          receipt,
          bankCode: draft.inquiry.recipient.bankCode,
        });
      };

      const onError = (err: unknown) => {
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
      navigation,
      setSelectedVoucherId,
    ]
  );

  const clearLocalSession = useAuthStore((s) => s.clearLocalSession);

  const handleCloseLockedSheet = useCallback(() => {
    setLockedMessage(null);
    if (ENV.USE_MOCK_API) {
      navigation.popToTop();
      return;
    }
    // nara-services revokes every session on PIN lock, so the user must log in again.
    void clearLocalSession();
  }, [clearLocalSession, navigation]);

  const handleDigit = (digit: string) => {
    if (isSubmitting || lockedMessage || isExpired) return;
    setErrorMsg(null);
    setPin((prev) => {
      if (prev.length >= PIN_LENGTH) return prev;
      const next = `${prev}${digit}`.slice(0, PIN_LENGTH);
      if (next.length === PIN_LENGTH) {
        submitPin(next);
      }
      return next;
    });
  };

  const handleBackspace = () => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Masukkan PIN" />

      <View style={styles.body}>
        <Text style={styles.title}>Konfirmasi Transaksi</Text>
        <Text style={styles.subtitle}>
          Masukkan 6 digit PIN wondr kamu untuk melanjutkan transaksi
        </Text>

        <View style={styles.dotsRow}>
          {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
            const filled = idx < pin.length;
            return (
              <View
                key={idx}
                style={[
                  styles.pinDot,
                  filled && styles.pinDotFilled,
                  errorMsg ? styles.pinDotError : null,
                ]}
              />
            );
          })}
        </View>

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        {ENV.USE_MOCK_API ? (
          <View style={styles.demoHint}>
            <Text style={styles.demoHintText}>Mode Mock · PIN Demo: 123456</Text>
          </View>
        ) : null}
      </View>

      <CustomNumpad onDigit={handleDigit} onBackspace={handleBackspace} showTripleZero={false} />

      <MaintenanceBottomSheet
        visible={lockedMessage !== null}
        title="PIN Terblokir Sementara"
        message={lockedMessage ?? ''}
        onClose={handleCloseLockedSheet}
      />

      <DraftExpiredSheet visible={isExpired} onDismiss={() => setIsExpired(false)} />

      <BrandedLoader visible={isSubmitting} variant="overlay" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  pinDotFilled: {
    borderColor: colors.brandTeal,
    backgroundColor: colors.brandTeal,
  },
  pinDotError: {
    borderColor: colors.expenseCoral,
  },
  errorText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  demoHint: {
    backgroundColor: colors.infoMint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  demoHintText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
});
