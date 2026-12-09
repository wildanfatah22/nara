import React, { useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Mic, RotateCcw, Send, Square, X } from 'lucide-react-native';
import { BottomSheetModal, NaraMascot } from '@/components';
import { ENV } from '@/config/env';
import { colors, radius, spacing, typography } from '@/theme';
import { useVoiceRecorder, type VoiceRecordingResult } from '../hooks/useVoiceRecorder';
import { ASSISTANT_MESSAGE_MAX_LENGTH } from '../utils/chatMessages';
import {
  MAX_VOICE_DURATION_SEC,
  describeRecordingStatus,
  formatTimer,
} from '../utils/voiceRecording';

export type { VoiceRecordingResult } from '../hooks/useVoiceRecorder';

/** Mock mode only: ready-made "transcripts" to pick from after recording. */
const VOICE_TRANSCRIPT_SAMPLES = [
  'Transfer ke Siti dua ratus ribu',
  'Isi GoPay nomor biasa 100 ribu',
  'Bulan ini aku habis berapa buat makan?',
  'Bayar listrik bulan ini',
  'Split bill Resto Menteng ke Siti dan Dewi sama rata',
] as const;

interface VoiceRecorderModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitVoice: (result: VoiceRecordingResult) => void;
}

export function VoiceRecorderModal({ visible, onClose, onSubmitVoice }: VoiceRecorderModalProps) {
  const {
    step,
    errorMessage,
    capturedDurationSec,
    liveSeconds,
    countdown,
    pulseAnim,
    startRecording,
    cancel,
    stopAndSend,
    sendSimulated,
  } = useVoiceRecorder({ visible, onClose, onSubmitVoice });
  const [draftTranscript, setDraftTranscript] = useState('');
  // A typed transcript belongs to one recording; drop it when the sheet closes.
  if (!visible && draftTranscript) setDraftTranscript('');

  const handleCancel = () => void cancel();
  const handleRecordAgain = () => {
    setDraftTranscript('');
    void startRecording();
  };
  const canSendDraft = Boolean(draftTranscript.trim());

  return (
    <BottomSheetModal
      visible={visible}
      onClose={handleCancel}
      avoidKeyboard={step === 'SIMULATE_TRANSCRIPT'}
      sheetStyle={styles.sheet}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <NaraMascot variant="head" size={26} />
          <Text style={styles.title} accessibilityRole="header">
            {step === 'SIMULATE_TRANSCRIPT' ? 'Konfirmasi Perintah Suara' : 'Input Suara'}
          </Text>
        </View>
        <Pressable
          onPress={handleCancel}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Tutup input suara"
        >
          <X size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      {step === 'PREPARING' ? (
        <View style={styles.centerBox}>
          <NaraMascot variant="head" mood="curious" size={56} backdrop="ivory" animated />
          <ActivityIndicator size="small" color={colors.brandOrangeDark} />
          <Text style={styles.subtitle}>Menyiapkan mikrofon...</Text>
        </View>
      ) : null}

      {step === 'PERMISSION_DENIED' ? (
        <View style={styles.centerBox}>
          <View style={styles.deniedBadge}>
            <Mic size={26} color={colors.expenseCoral} />
          </View>
          <Text style={styles.stateTitle}>Izin Mikrofon Diperlukan</Text>
          <Text style={styles.subtitleCenter}>
            Aktifkan izin mikrofon di pengaturan perangkat agar kamu bisa memberi perintah suara ke
            Sahabat Wondr.
          </Text>
          <View style={styles.actionRow}>
            <SecondaryButton label="Tutup" onPress={handleCancel} />
            <PrimaryButton label="Coba Lagi" onPress={handleRecordAgain} />
          </View>
        </View>
      ) : null}

      {step === 'ERROR' ? (
        <View style={styles.centerBox}>
          <NaraMascot variant="head" mood="concerned" size={56} backdrop="ivory" />
          <Text style={styles.stateTitle}>Gagal Merekam Suara</Text>
          <Text style={styles.subtitleCenter}>{errorMessage}</Text>
          <View style={styles.actionRow}>
            <SecondaryButton label="Tutup" onPress={handleCancel} />
            <PrimaryButton label="Ulangi" onPress={handleRecordAgain} />
          </View>
        </View>
      ) : null}

      {step === 'RECORDING' ? (
        <View style={styles.recordingContainer}>
          <NaraMascot variant="head" mood="curious" size={56} backdrop="ivory" animated />
          <Text style={styles.subtitleCenter}>
            NARA lagi menyimak! Ucapkan perintahmu, misalnya &ldquo;Transfer ke Siti dua ratus
            ribu&rdquo;.
          </Text>

          <View style={styles.pulseWrapper} importantForAccessibility="no-hide-descendants">
            <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseAnim }] }]} />
            <View style={styles.micCircle}>
              <Mic size={30} color={colors.bgPrimary} />
            </View>
          </View>

          <Text
            style={[styles.timerText, countdown.isNearLimit && styles.timerTextWarning]}
            accessibilityLabel={`Durasi rekaman ${liveSeconds} dari ${MAX_VOICE_DURATION_SEC} detik`}
          >
            {formatTimer(liveSeconds)}
            <Text style={styles.timerLimit}> / {formatTimer(MAX_VOICE_DURATION_SEC)}</Text>
          </Text>
          <View style={styles.liveBadge} accessibilityLiveRegion="polite">
            <View style={styles.liveDot} />
            <Text style={styles.liveLabel}>{describeRecordingStatus(countdown)}</Text>
          </View>

          <View style={styles.actionRow}>
            <SecondaryButton label="Batal" onPress={handleCancel} />
            <Pressable
              onPress={() => void stopAndSend()}
              style={({ pressed }) => [styles.stopBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Square size={14} color={colors.bgPrimary} fill={colors.bgPrimary} />
              <Text style={styles.stopBtnText}>
                {ENV.USE_MOCK_API ? 'Selesai Rekam' : 'Stop & Kirim'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {step === 'SIMULATE_TRANSCRIPT' ? (
        <View style={styles.transcriptStep}>
          <View style={styles.recordedPill}>
            <Mic size={14} color={colors.incomeGreen} />
            <Text style={styles.recordedPillText}>
              Audio berhasil direkam ({formatTimer(capturedDurationSec)})
            </Text>
          </View>

          <Text style={styles.subtitle}>
            Di mode demo Expo Go, pilih hasil transkrip ucapanmu atau ketik ulang agar langsung
            muncul sebagai bubble percakapan:
          </Text>

          <ScrollView style={styles.chipScroll} contentContainerStyle={styles.voiceList}>
            {VOICE_TRANSCRIPT_SAMPLES.map((sample) => (
              <Pressable
                key={sample}
                onPress={() => sendSimulated(sample)}
                style={({ pressed }) => [styles.voiceOption, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`Kirim transkrip: ${sample}`}
              >
                <Mic size={15} color={colors.brandOrangeDark} />
                <Text style={styles.voiceOptionText}>&ldquo;{sample}&rdquo;</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.customRow}>
            <TextInput
              value={draftTranscript}
              onChangeText={setDraftTranscript}
              placeholder="Atau tulis kalimat yang barusan diucapkan..."
              placeholderTextColor={colors.textMuted}
              returnKeyType="send"
              onSubmitEditing={() => sendSimulated(draftTranscript)}
              maxLength={ASSISTANT_MESSAGE_MAX_LENGTH}
              style={styles.customInput}
              accessibilityLabel="Tulis transkrip ucapan"
            />
            <Pressable
              onPress={() => sendSimulated(draftTranscript)}
              disabled={!canSendDraft}
              style={({ pressed }) => [
                styles.sendTranscriptBtn,
                !canSendDraft && styles.sendTranscriptBtnDisabled,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Kirim transkrip"
              accessibilityState={{ disabled: !canSendDraft }}
            >
              <Send size={16} color={colors.textPrimary} />
            </Pressable>
          </View>

          <Pressable
            onPress={handleRecordAgain}
            style={({ pressed }) => [styles.reRecordBtn, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <RotateCcw size={14} color={colors.textSecondary} />
            <Text style={styles.reRecordText}>Rekam Ulang</Text>
          </Pressable>
        </View>
      ) : null}
    </BottomSheetModal>
  );
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      <Text style={styles.primaryBtnText}>{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      <Text style={styles.secondaryBtnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  subtitleCenter: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
    textAlign: 'center',
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  deniedBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.tilePink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  recordingContainer: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  pulseWrapper: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  pulseRing: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.tileOrange,
  },
  micCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.brandOrangeDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    ...typography.h1,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  timerTextWarning: {
    color: colors.expenseCoral,
  },
  timerLimit: {
    ...typography.body,
    color: colors.textMuted,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.bgSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.expenseCoral,
  },
  liveLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.xs,
  },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgPrimary,
  },
  secondaryBtnText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  primaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandTeal,
  },
  primaryBtnText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  stopBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.surfaceDark,
  },
  stopBtnText: {
    ...typography.bodyBold,
    color: colors.bgPrimary,
  },
  transcriptStep: {
    gap: spacing.sm + 2,
  },
  recordedPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.infoMint,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  recordedPillText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  chipScroll: {
    maxHeight: 220,
  },
  voiceList: {
    gap: spacing.xs + 2,
  },
  voiceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 3,
  },
  voiceOptionText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    flex: 1,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  customInput: {
    flex: 1,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSecondary,
    paddingHorizontal: spacing.md,
    ...typography.caption,
    color: colors.textPrimary,
  },
  sendTranscriptBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brandTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendTranscriptBtnDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  reRecordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  reRecordText: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
