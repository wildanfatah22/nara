import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, CustomNumpad, MaintenanceBottomSheet, ScreenHeader } from '@/components';
import { ENV } from '@/config/env';
import { colors, radius, spacing, typography } from '@/theme';
import { PIN_LENGTH } from '@/utils/validators';
import { useScreenCaptureGuard } from '@/hooks/useScreenCaptureGuard';
import { DraftExpiredSheet } from '../components/DraftExpiredSheet';
import { usePinSubmission } from '../hooks/usePinSubmission';

type Props = NativeStackScreenProps<RootStackParamList, 'PinVerification'>;

export function PinVerificationScreen({ navigation, route }: Props) {
  // FLAG_SECURE / iOS capture guard, gated by FEATURES.screenCaptureGuard.
  useScreenCaptureGuard();

  const { draft, idempotencyKey } = route.params;
  const {
    pin,
    errorMsg,
    lockedMessage,
    isExpired,
    isSubmitting,
    handleDigit,
    handleBackspace,
    handleCloseLockedSheet,
    dismissExpired,
  } = usePinSubmission({
    draft,
    idempotencyKey,
    onDone: (receipt) =>
      navigation.replace('TransferSuccess', {
        receipt,
        bankCode: draft.inquiry.recipient.bankCode,
        fromChat: draft.fromChat,
        methodLabel: draft.transferMethodLabel,
        kind: draft.assistantContext?.kind,
      }),
    onMockLockClosed: () => navigation.popToTop(),
  });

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

      <DraftExpiredSheet visible={isExpired} onDismiss={dismissExpired} />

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
