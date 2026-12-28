import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, AlertTriangle, ArrowLeft, Pencil, X } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TransferDraft } from '@/app/navigation/types';
import {
  BrandedLoader,
  CustomNumpad,
  MaintenanceBottomSheet,
  NaraMascot,
  SheetHandle,
  SlideToConfirm,
  SourceAccountPickerModal,
} from '@/components';
import { ENV } from '@/config/env';
import { useAccounts } from '@/features/transaksi/hooks/useTransaksiData';
import { useScreenCaptureGuard } from '@/hooks/useScreenCaptureGuard';
import type { AccountItem, TransferMethodOption } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, interaction, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { MAX_TRANSFER_NOTE_LENGTH, PIN_LENGTH } from '@/utils/validators';
import { DraftExpiredSheet } from '../components/DraftExpiredSheet';
import { usePinSubmission } from '../hooks/usePinSubmission';
import { isDraftExpired } from '../utils/draftExpiry';

type Props = NativeStackScreenProps<RootStackParamList, 'TransferConfirm'>;

function createIdempotencyKey(): string {
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Transfer confirmation as a sheet over the screen it came from (NARA chat or "Isi nominal"):
 * the user checks the draft, may switch method / source / note, slides, and enters the PIN in
 * the same sheet. Transfer methods and fees come only from the inquiry (Zero-Hardcode).
 */
export function TransferConfirmScreen({ navigation, route }: Props) {
  const { draft } = route.params;
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { accounts } = useAccounts();

  const [step, setStep] = useState<'confirm' | 'pin'>('confirm');
  const [isExpired, setIsExpired] = useState(false);
  const [methodCode, setMethodCode] = useState(draft.transferMethod);
  const [sourceId, setSourceId] = useState(draft.sourceAccountId);
  const [note, setNote] = useState(draft.note);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [isPickingSource, setIsPickingSource] = useState(false);

  // One key per confirmation session: a retry or double slide cannot debit twice.
  const idempotencyKey = useMemo(() => createIdempotencyKey(), []);

  const kind = draft.assistantContext?.kind;
  const isQris = kind === 'QRIS';
  const isPayment = kind !== undefined && kind !== 'TRANSFER';
  // Chat and recurring drafts lock their source account on the server; only manual ones switch.
  const canChangeSource = !draft.assistantContext && !draft.fromChat;
  const canEditNote = !isPayment;

  const methods = draft.inquiry.availableMethods;
  const method: TransferMethodOption | undefined = methods.find((m) => m.code === methodCode);
  const source = accounts.find((a) => a.id === sourceId);

  const effectiveDraft: TransferDraft = {
    ...draft,
    transferMethod: method?.code ?? draft.transferMethod,
    transferMethodLabel: method?.label ?? draft.transferMethodLabel,
    adminFee: method?.adminFee ?? draft.adminFee,
    note: note.trim(),
    ...(source
      ? {
          sourceAccountId: source.id,
          sourceProductName: source.productName,
          sourceAccountNumber: source.accountNumber,
          sourceBalance: source.effectiveBalance,
        }
      : {}),
  };

  const qrisDiscount = draft.assistantContext?.qrisPayload?.discountAmount ?? 0;
  const total = Math.max(0, effectiveDraft.amount + effectiveDraft.adminFee - qrisDiscount);
  const balance = source?.effectiveBalance ?? effectiveDraft.sourceBalance;
  const shortfall = total - balance;
  const isShort = shortfall > 0;
  const rescueAccount: AccountItem | undefined = canChangeSource
    ? accounts.find((a) => a.id !== effectiveDraft.sourceAccountId && a.effectiveBalance >= total)
    : undefined;

  const recipient = draft.inquiry.recipient;
  const title = isQris
    ? 'Konfirmasi QRIS'
    : isPayment
      ? 'Konfirmasi pembayaran'
      : 'Konfirmasi transfer';

  const close = () => navigation.goBack();

  const handleSlide = () => {
    if (isDraftExpired(draft)) {
      setIsExpired(true);
      return;
    }
    setIsEditingNote(false);
    setStep('pin');
  };

  return (
    <View style={styles.root}>
      <Pressable
        style={styles.backdrop}
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel="Tutup konfirmasi"
      />
      <KeyboardAvoidingView behavior="padding" style={styles.avoider} pointerEvents="box-none">
        <SlideUp>
          <View
            style={[
              styles.sheet,
              {
                // A % maxHeight would resolve against the sheet's own content; use the window.
                maxHeight: windowHeight - insets.top - spacing.xl,
                // The PIN step's keypad runs to the screen edge and handles the inset itself.
                paddingBottom: step === 'pin' ? 0 : insets.bottom + spacing.lg,
              },
            ]}
          >
            <SheetHandle style={styles.handle} />

            {step === 'pin' ? (
              <PinStep
                draft={effectiveDraft}
                total={total}
                idempotencyKey={idempotencyKey}
                onBack={() => setStep('confirm')}
                onClose={close}
                onDone={(receipt) =>
                  navigation.replace('TransferSuccess', {
                    receipt,
                    bankCode: recipient.bankCode,
                    fromChat: draft.fromChat,
                    methodLabel: effectiveDraft.transferMethodLabel,
                  })
                }
                onMockLockClosed={() => navigation.popToTop()}
                bottomInset={insets.bottom + spacing.md}
              />
            ) : (
              <ScrollView
                bounces={false}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <SheetHeader title={title} onClose={close} />

                <Text style={styles.amount} adjustsFontSizeToFit numberOfLines={1}>
                  {formatIDR(effectiveDraft.amount)}
                </Text>
                <Text style={styles.toLine}>
                  ke{' '}
                  <Text style={styles.toStrong}>
                    {recipient.accountHolderName}, {recipient.bankName} {recipient.accountNumber}
                  </Text>
                </Text>

                {draft.extremeWarningText ? (
                  <View style={styles.extremeBox}>
                    <AlertTriangle size={18} color={colors.expenseCoral} />
                    <Text style={styles.extremeText}>{draft.extremeWarningText}</Text>
                  </View>
                ) : null}

                <View style={styles.box}>
                  <View style={styles.row}>
                    <Text style={styles.rowLabel}>Dari</Text>
                    <View style={styles.rowRight}>
                      <Text style={styles.rowValue} numberOfLines={1}>
                        {effectiveDraft.sourceProductName} {effectiveDraft.sourceAccountNumber}
                      </Text>
                      {canChangeSource ? (
                        <Pressable
                          onPress={() => setIsPickingSource(true)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel="Ganti rekening sumber"
                        >
                          <Text style={styles.link}>Ganti</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>

                  {isShort ? (
                    <View style={styles.shortBox} accessibilityLiveRegion="polite">
                      <AlertCircle size={16} color={colors.expenseCoral} />
                      <Text style={styles.shortText}>
                        Saldo kurang {formatIDR(shortfall)}.
                        {rescueAccount
                          ? ` ${rescueAccount.productName} ${rescueAccount.accountNumber} cukup untuk transfer ini.`
                          : ''}
                      </Text>
                      {rescueAccount ? (
                        <Pressable
                          onPress={() => setSourceId(rescueAccount.id)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={`Pakai ${rescueAccount.productName}`}
                        >
                          <Text style={styles.useText}>Pakai</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}

                  <View style={styles.divider} />

                  {qrisDiscount > 0 ? (
                    <View style={styles.row}>
                      <Text style={styles.rowLabel}>Potongan voucher</Text>
                      <Text style={styles.rowValue}>-{formatIDR(qrisDiscount)}</Text>
                    </View>
                  ) : methods.length > 1 && !isPayment ? (
                    <View style={styles.methods} accessibilityRole="radiogroup">
                      {methods.map((m) => {
                        const selected = m.code === effectiveDraft.transferMethod;
                        return (
                          <Pressable
                            key={m.code}
                            onPress={() => setMethodCode(m.code)}
                            style={[styles.methodTile, selected && styles.methodTileOn]}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: selected }}
                            accessibilityLabel={`${m.label}, biaya ${formatIDR(m.adminFee)}`}
                          >
                            <Text style={styles.methodName}>{m.label}</Text>
                            <Text style={[styles.methodFee, selected && styles.methodFeeOn]}>
                              {formatIDR(m.adminFee)}, instan
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : (
                    <View style={styles.row}>
                      <Text style={styles.rowLabel}>Biaya</Text>
                      <View style={styles.rowRight}>
                        <View style={styles.feeBadge}>
                          <Text style={styles.feeBadgeText}>
                            {effectiveDraft.transferMethodLabel}
                          </Text>
                        </View>
                        <Text style={styles.rowValue}>{formatIDR(effectiveDraft.adminFee)}</Text>
                      </View>
                    </View>
                  )}

                  {canEditNote ? (
                    <>
                      <View style={styles.divider} />
                      {isEditingNote ? (
                        <TextInput
                          value={note}
                          onChangeText={setNote}
                          onBlur={() => setIsEditingNote(false)}
                          autoFocus
                          maxLength={MAX_TRANSFER_NOTE_LENGTH}
                          placeholder="Tulis catatan"
                          placeholderTextColor={colors.textMuted}
                          returnKeyType="done"
                          style={styles.noteInput}
                          accessibilityLabel="Catatan transfer"
                        />
                      ) : (
                        <Pressable
                          onPress={() => setIsEditingNote(true)}
                          style={styles.row}
                          accessibilityRole="button"
                          accessibilityLabel={note ? `Catatan ${note}. Ubah` : 'Tambah catatan'}
                        >
                          <Text style={styles.rowLabel}>Catatan</Text>
                          {note ? (
                            <View style={styles.rowRight}>
                              <Text style={styles.rowValue} numberOfLines={1}>
                                {note}
                              </Text>
                              <Pencil size={14} color={colors.textSecondary} />
                            </View>
                          ) : (
                            <Text style={styles.link}>Tambah</Text>
                          )}
                        </Pressable>
                      )}
                    </>
                  ) : null}
                </View>

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>{formatIDR(total)}</Text>
                </View>

                <SlideToConfirm
                  label={
                    isShort
                      ? 'Saldo belum cukup'
                      : isPayment
                        ? 'Geser untuk bayar'
                        : 'Geser untuk transfer'
                  }
                  disabled={isShort}
                  onConfirm={handleSlide}
                />
              </ScrollView>
            )}
          </View>
        </SlideUp>
      </KeyboardAvoidingView>

      <SourceAccountPickerModal
        visible={isPickingSource}
        accounts={accounts}
        selectedAccountId={effectiveDraft.sourceAccountId}
        onSelect={(account) => {
          setSourceId(account.id);
          setIsPickingSource(false);
        }}
        onClose={() => setIsPickingSource(false)}
      />
      <DraftExpiredSheet visible={isExpired} onDismiss={() => setIsExpired(false)} />
    </View>
  );
}

/** The PIN step inside the same sheet; mounted only while shown, so the capture guard is too. */
function PinStep({
  draft,
  total,
  idempotencyKey,
  onBack,
  onClose,
  onDone,
  onMockLockClosed,
  bottomInset,
}: {
  draft: TransferDraft;
  total: number;
  idempotencyKey: string;
  onBack: () => void;
  onClose: () => void;
  onDone: Parameters<typeof usePinSubmission>[0]['onDone'];
  onMockLockClosed: () => void;
  bottomInset: number;
}) {
  // FLAG_SECURE / iOS capture guard, gated by FEATURES.screenCaptureGuard.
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
      <SheetHeader title="Masukkan PIN" onClose={onClose} onBack={onBack} />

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

function SheetHeader({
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

/** Slides the sheet up once when the route opens (the backdrop fades with the route). */
function SlideUp({ children }: { children: React.ReactNode }) {
  const [offset] = useState(() => new Animated.Value(SLIDE_DISTANCE));
  useEffect(() => {
    Animated.timing(offset, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [offset]);
  return <Animated.View style={{ transform: [{ translateY: offset }] }}>{children}</Animated.View>;
}

const SLIDE_DISTANCE = 480;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlayBackdrop,
  },
  avoider: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: spacing.lg,
  },
  handle: {
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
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
  amount: {
    ...typography.displayAmount,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  toLine: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  toStrong: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  extremeBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSurface,
  },
  extremeText: {
    ...typography.caption,
    flex: 1,
    color: colors.textPrimary,
  },
  box: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.bgSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 44,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  rowLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  rowValue: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  link: {
    ...typography.captionMedium,
    fontWeight: '700',
    color: colors.brandOrangeDark,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
  },
  shortBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSurface,
  },
  shortText: {
    ...typography.caption,
    flex: 1,
    color: colors.textPrimary,
  },
  useText: {
    ...typography.captionMedium,
    fontWeight: '700',
    color: colors.brandOrangeDark,
  },
  feeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.tileMint,
  },
  feeBadgeText: {
    ...typography.micro,
    fontWeight: '700',
    color: colors.tealInk,
  },
  methods: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  methodTile: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  methodTileOn: {
    borderColor: colors.naraTileTeal,
    backgroundColor: colors.tileMint,
  },
  methodName: {
    ...typography.captionMedium,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  methodFee: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  methodFeeOn: {
    color: colors.tealInk,
  },
  noteInput: {
    ...typography.body,
    minHeight: 44,
    color: colors.textPrimary,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  totalLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  totalValue: {
    ...typography.h3,
    fontWeight: '800',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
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
