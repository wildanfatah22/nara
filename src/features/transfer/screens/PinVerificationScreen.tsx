import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { ArrowLeft } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, CustomNumpad, MaintenanceBottomSheet } from '@/components';
import { ENV } from '@/config/env';
import { ApiClientError, type TransferReceiptData } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { PIN_LENGTH, validatePin } from '@/utils/validators';
import {
  useExecuteAssistantTopupBillMutation,
  useExecuteQrisMutation,
  useExecuteTransferMutation,
} from '../hooks/useTransferData';

type Props = NativeStackScreenProps<RootStackParamList, 'PinVerification'>;

export function PinVerificationScreen({ navigation, route }: Props) {
  // Enforce Android FLAG_SECURE & iOS capture guard matching wondr.mp4 blacked-out PIN screen
  usePreventScreenCapture();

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

  useEffect(() => {
    return () => {
      // Clear sensitive PIN state from memory on unmount
      setPin('');
    };
  }, []);

  const submitPin = useCallback(
    (enteredPin: string) => {
      if (!validatePin(enteredPin) || isSubmitting) return;
      setErrorMsg(null);
      setPin('');

      const onSuccess = (receipt: TransferReceiptData) => {
        navigation.replace('TransferSuccess', {
          receipt,
          bankCode: draft.inquiry.recipient.bankCode,
        });
      };

      const onError = (err: unknown) => {
        if (err instanceof ApiClientError && err.code === 'PIN_LOCKED') {
          setLockedMessage(err.message);
          return;
        }
        setErrorMsg(
          err instanceof ApiClientError
            ? err.message
            : 'Transaksi gagal diproses. Silakan coba kembali.'
        );
      };

      if (
        draft.assistantContext?.kind === 'QRIS' &&
        draft.assistantContext.qrisPayload
      ) {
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

  const handleDigit = (digit: string) => {
    if (isSubmitting || lockedMessage) return;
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
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Masukkan PIN</Text>
        <View style={styles.headerSpacer} />
      </View>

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

      <CustomNumpad
        onDigit={handleDigit}
        onBackspace={handleBackspace}
        showTripleZero={false}
      />

      <MaintenanceBottomSheet
        visible={lockedMessage !== null}
        title="PIN Terblokir Sementara"
        message={lockedMessage ?? ''}
        onClose={() => {
          setLockedMessage(null);
          navigation.popToTop();
        }}
      />

      <BrandedLoader visible={isSubmitting} variant="overlay" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  headerSpacer: {
    width: 36,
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
  pressed: {
    opacity: 0.72,
  },
});
