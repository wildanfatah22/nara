import React, { useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, X } from 'lucide-react-native';
import type { TransferDraft } from '@/app/navigation/types';
import { BrandedLoader, CustomNumpad, MaintenanceBottomSheet, NaraMascot } from '@/components';
import { ENV } from '@/config/env';
import { useScreenCaptureGuard } from '@/hooks/useScreenCaptureGuard';
import { useUiStore } from '@/store/uiStore';
import { colors, interaction, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { PIN_LENGTH } from '@/utils/validators';
import { DraftExpiredSheet } from './DraftExpiredSheet';
import { usePinSubmission } from '../hooks/usePinSubmission';

/** Shared header for the confirmation and PIN steps inside TransferConfirmScreen. */
export function TransferSheetHeader({
  title,
  onClose,
  onBack,
}: {
  title: string;
  onClose: () => void;
  onBack?: () => void;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          style={styles.headerBtnPlain}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke konfirmasi"
          hitSlop={8}
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
      ) : null}
      <Text style={styles.headerTitle} accessibilityRole="header">
        {title}
      </Text>
      <Pressable
        onPress={onClose}
        style={({ pressed }) => [styles.closeBtn, pressed && interaction.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Tutup"
        hitSlop={8}
      >
        <X size={18} color={colors.textPrimary} />
      </Pressable>
    </View>
  );
}

interface TransferConfirmPinStepProps {
  draft: TransferDraft;
  total: number;
  idempotencyKey: string;
  onBack: () => void;
  onClose: () => void;
  onDone: Parameters<typeof usePinSubmission>[0]['onDone'];
  onMockLockClosed: () => void;
  bottomInset: number;
}

/** The PIN step inside the confirmation sheet; mounted only while shown so FLAG_SECURE is scoped to it. */
export function TransferConfirmPinStep({
  draft,
  total,
  idempotencyKey,
  onBack,
  onClose,
  onDone,
  onMockLockClosed,
  bottomInset,
}: TransferConfirmPinStepProps) {
  useScreenCaptureGuard();
  const openComingSoon = useUiStore((s) => s.openComingSoon);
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
  } = usePinSubmission({ draft, idempotencyKey, onDone, onMockLockClosed });

  // Android back returns to the confirmation instead of leaving the sheet.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!isSubmitting) onBack();
      return true;
    });
    return () => sub.remove();
  }, [isSubmitting, onBack]);

  const { recipient } = draft.inquiry;

  return (
    <View>
      <TransferSheetHeader title="Masukkan PIN" onClose={onClose} onBack={onBack} />

      <View style={styles.summary}>
        {draft.fromChat ? (
          <NaraMascot variant="head" mood="calm" size={28} />
        ) : (
          <View style={styles.initials}>
            <Text style={styles.initialsText}>{recipient.initials}</Text>
          </View>
        )}
        <Text style={styles.summaryText} numberOfLines={2}>
          <Text style={styles.toStrong}>{formatIDR(total)}</Text> ke {recipient.accountHolderName},{' '}
          {recipient.bankName}
        </Text>
      </View>

      <View style={styles.dotsRow} accessibilityLabel={`${pin.length} dari ${PIN_LENGTH} digit`}>
        {Array.from({ length: PIN_LENGTH }).map((_, idx) => (
          <View
            key={idx}
            style={[
              styles.pinDot,
              idx < pin.length && styles.pinDotFilled,
              errorMsg ? styles.pinDotError : null,
            ]}
          />
        ))}
      </View>

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
      {ENV.USE_MOCK_API ? <Text style={styles.demoHint}>Mode Mock · PIN Demo: 123456</Text> : null}

      <Pressable
        onPress={() => openComingSoon('Lupa PIN')}
        style={styles.forgot}
        accessibilityRole="button"
        hitSlop={8}
      >
        <Text style={styles.link}>Lupa PIN?</Text>
      </Pressable>

      {/* Edge to edge, down under the home indicator, like the full-screen PIN keypad. */}
      <View style={[styles.keypad, { paddingBottom: bottomInset }]}>
        <CustomNumpad onDigit={handleDigit} onBackspace={handleBackspace} showTripleZero={false} />
      </View>

      <MaintenanceBottomSheet
        visible={lockedMessage !== null}
        title="PIN Terblokir Sementara"
        message={lockedMessage ?? ''}
        onClose={handleCloseLockedSheet}
      />
      <DraftExpiredSheet visible={isExpired} onDismiss={dismissExpired} />
      <BrandedLoader visible={isSubmitting} variant="overlay" />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerBtnPlain: {
    width: 28,
    alignItems: 'flex-start',
  },
  headerTitle: {
    ...typography.bodyBold,
    flex: 1,
    color: colors.textPrimary,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tileGray,
  },
  toStrong: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  link: {
    ...typography.captionMedium,
    fontWeight: '700',
    color: colors.brandOrangeDark,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.bgSecondary,
  },
  initials: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tileBlue,
  },
  initialsText: {
    ...typography.micro,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  summaryText: {
    ...typography.caption,
    flex: 1,
    color: colors.textPrimary,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.xl,
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
  },
  pinDotFilled: {
    borderColor: colors.textPrimary,
    backgroundColor: colors.textPrimary,
  },
  pinDotError: {
    borderColor: colors.expenseCoral,
  },
  errorText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  demoHint: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  keypad: {
    marginHorizontal: -spacing.lg,
    backgroundColor: colors.bgSecondary,
  },
  forgot: {
    alignSelf: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
});
