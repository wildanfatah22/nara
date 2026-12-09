import React, { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { Mic, RotateCcw, Send, Square, X } from 'lucide-react-native';
import { BottomSheetModal, NaraMascot } from '@/components';
import { ENV } from '@/config/env';
import { colors, radius, spacing, typography } from '@/theme';

// Speech-optimized AAC preset (16 kHz mono, 24 kbps): 5-8x smaller .m4a payload for fast STT upload
const SPEECH_RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 24000,
};

/** Voice commands are short; a cap keeps uploads small and speech-to-text within the server's time limit. */
const MAX_VOICE_DURATION_SEC = 30;
/** Show an auto-stop countdown during the last few seconds. */
const AUTO_STOP_WARNING_SEC = 5;

const VOICE_TRANSCRIPT_SAMPLES = [
  'Transfer ke Siti dua ratus ribu',
  'Isi GoPay nomor biasa 100 ribu',
  'Bulan ini aku habis berapa buat makan?',
  'Bayar listrik bulan ini',
  'Split bill Resto Menteng ke Siti dan Dewi sama rata',
] as const;

type RecorderStep =
  | 'PREPARING'
  | 'RECORDING'
  | 'PERMISSION_DENIED'
  | 'ERROR'
  | 'SIMULATE_TRANSCRIPT';

export interface VoiceRecordingResult {
  audioUri: string;
  durationSec: number;
  simulatedTranscript?: string;
}

interface VoiceRecorderModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitVoice: (result: VoiceRecordingResult) => void;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const secs = (safe % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export function VoiceRecorderModal({
  visible,
  onClose,
  onSubmitVoice,
}: VoiceRecorderModalProps) {
  const audioRecorder = useAudioRecorder(SPEECH_RECORDING_OPTIONS);
  const recorderState = useAudioRecorderState(audioRecorder, 150);

  const [step, setStep] = useState<RecorderStep>('PREPARING');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturedDurationSec, setCapturedDurationSec] = useState<number>(1);
  const [draftTranscript, setDraftTranscript] = useState<string>('');

  // Async recorder steps check this to bail out if the modal closed meanwhile.
  const visibleRef = useRef(visible);
  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);
  const isStoppingRef = useRef(false);
  const [pulseAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (step !== 'RECORDING') {
      pulseAnim.setValue(1);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.18,
          duration: 620,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 620,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [pulseAnim, step]);

  const safeStopRecorder = useCallback(async () => {
    try {
      if (audioRecorder.isRecording) {
        await audioRecorder.stop();
      }
    } catch {
      // Abaikan error saat membersihkan sesi rekaman
    }
    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
    } catch {
      // Abaikan jika audio mode gagal di-reset
    }
  }, [audioRecorder]);

  const startRecording = useCallback(async () => {
    setStep('PREPARING');
    setErrorMessage('');
    setCapturedUri(null);
    setDraftTranscript('');
    isStoppingRef.current = false;

    try {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!visibleRef.current) return;

      if (!granted) {
        setStep('PERMISSION_DENIED');
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      if (!visibleRef.current) return;

      await audioRecorder.prepareToRecordAsync();
      if (!visibleRef.current) return;

      audioRecorder.record();
      setStep('RECORDING');
    } catch {
      if (!visibleRef.current) return;
      setErrorMessage(
        'Mikrofon tidak dapat diaktifkan saat ini. Pastikan tidak dipakai aplikasi lain.'
      );
      setStep('ERROR');
    }
  }, [audioRecorder]);

  // Opening/closing the modal starts/stops the native recorder (an external system), and
  // startRecording resets the step UI before its first await.
  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void startRecording();
    } else {
      void safeStopRecorder();
    }
  }, [safeStopRecorder, startRecording, visible]);

  const handleCancel = useCallback(async () => {
    await safeStopRecorder();
    onClose();
  }, [onClose, safeStopRecorder]);

  const handleStopAndNext = useCallback(async () => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;

    const elapsedSec = Math.max(
      1,
      Math.round((recorderState.durationMillis || audioRecorder.currentTime * 1000) / 1000)
    );

    try {
      if (audioRecorder.isRecording) {
        await audioRecorder.stop();
      }
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
    } catch {
      // Tetap lanjutkan memakai URI bila tersedia atau fallback
    }

    const recordedUri = audioRecorder.uri ?? recorderState.url ?? null;
    if (!recordedUri && !ENV.USE_MOCK_API) {
      setErrorMessage('File rekaman suara tidak ditemukan di perangkat. Coba rekam ulang ya.');
      setStep('ERROR');
      isStoppingRef.current = false;
      return;
    }

    const audioUri = recordedUri ?? 'file://voice-command.m4a';
    setCapturedDurationSec(elapsedSec);
    setCapturedUri(audioUri);

    if (ENV.USE_MOCK_API) {
      setStep('SIMULATE_TRANSCRIPT');
      isStoppingRef.current = false;
      return;
    }

    onClose();
    onSubmitVoice({
      audioUri,
      durationSec: elapsedSec,
    });
    isStoppingRef.current = false;
  }, [audioRecorder, onClose, onSubmitVoice, recorderState.durationMillis, recorderState.url]);

  const handleSendSimulated = useCallback(
    (transcriptText: string) => {
      const cleaned = transcriptText.trim();
      if (!cleaned) return;
      const uri = capturedUri ?? 'file://voice-command.m4a';
      onClose();
      onSubmitVoice({
        audioUri: uri,
        durationSec: capturedDurationSec,
        simulatedTranscript: cleaned,
      });
    },
    [capturedDurationSec, capturedUri, onClose, onSubmitVoice]
  );

  const liveSeconds = Math.floor(
    (recorderState.durationMillis || audioRecorder.currentTime * 1000) / 1000
  );
  const secondsLeft = Math.max(0, MAX_VOICE_DURATION_SEC - liveSeconds);
  const isNearLimit = secondsLeft <= AUTO_STOP_WARNING_SEC;

  // Stop and send automatically once the recording hits the limit.
  const autoStopRecording = useEffectEvent(() => {
    void handleStopAndNext();
  });
  useEffect(() => {
    if (step !== 'RECORDING') return;
    const timer = setTimeout(autoStopRecording, MAX_VOICE_DURATION_SEC * 1000);
    return () => clearTimeout(timer);
  }, [step]);

  return (
    <BottomSheetModal
      visible={visible}
      onClose={() => void handleCancel()}
      avoidKeyboard={step === 'SIMULATE_TRANSCRIPT'}
      sheetStyle={styles.sheet}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <NaraMascot variant="head" size={26} />
          <Text style={styles.title}>
            {step === 'SIMULATE_TRANSCRIPT' ? 'Konfirmasi Perintah Suara' : 'Input Suara'}
          </Text>
        </View>
        <Pressable onPress={() => void handleCancel()} hitSlop={8}>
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
            <Pressable
              onPress={() => void handleCancel()}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryBtnText}>Tutup</Text>
            </Pressable>
            <Pressable
              onPress={() => void startRecording()}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.primaryBtnText}>Coba Lagi</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {step === 'ERROR' ? (
        <View style={styles.centerBox}>
          <NaraMascot variant="head" mood="concerned" size={56} backdrop="ivory" />
          <Text style={styles.stateTitle}>Gagal Merekam Suara</Text>
          <Text style={styles.subtitleCenter}>{errorMessage}</Text>
          <View style={styles.actionRow}>
            <Pressable
              onPress={() => void handleCancel()}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryBtnText}>Tutup</Text>
            </Pressable>
            <Pressable
              onPress={() => void startRecording()}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.primaryBtnText}>Ulangi</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {step === 'RECORDING' ? (
        <View style={styles.recordingContainer}>
          <NaraMascot variant="head" mood="curious" size={56} backdrop="ivory" animated />
          <Text style={styles.subtitleCenter}>
            NARA lagi menyimak! Ucapkan perintahmu, misalnya &ldquo;Transfer ke Siti dua ratus ribu&rdquo;.
          </Text>

          <View style={styles.pulseWrapper}>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            />
            <View style={styles.micCircle}>
              <Mic size={30} color={colors.bgPrimary} />
            </View>
          </View>

          <Text style={[styles.timerText, isNearLimit && styles.timerTextWarning]}>
            {formatTimer(liveSeconds)}
            <Text style={styles.timerLimit}> / {formatTimer(MAX_VOICE_DURATION_SEC)}</Text>
          </Text>
          <View style={styles.liveBadge} accessibilityLiveRegion="polite">
            <View style={styles.liveDot} />
            <Text style={styles.liveLabel}>
              {isNearLimit
                ? `Berhenti otomatis dalam ${secondsLeft} dtk`
                : 'Sedang merekam audio...'}
            </Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={() => void handleCancel()}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryBtnText}>Batal</Text>
            </Pressable>
            <Pressable
              onPress={() => void handleStopAndNext()}
              style={({ pressed }) => [styles.stopBtn, pressed && styles.pressed]}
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
                onPress={() => handleSendSimulated(sample)}
                style={({ pressed }) => [styles.voiceOption, pressed && styles.pressed]}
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
              onSubmitEditing={() => handleSendSimulated(draftTranscript)}
              style={styles.customInput}
            />
            <Pressable
              onPress={() => handleSendSimulated(draftTranscript)}
              disabled={!draftTranscript.trim()}
              style={({ pressed }) => [
                styles.sendTranscriptBtn,
                !draftTranscript.trim() && styles.sendTranscriptBtnDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Send size={16} color={colors.textPrimary} />
            </Pressable>
          </View>

          <Pressable
            onPress={() => void startRecording()}
            style={({ pressed }) => [styles.reRecordBtn, pressed && styles.pressed]}
          >
            <RotateCcw size={14} color={colors.textSecondary} />
            <Text style={styles.reRecordText}>Rekam Ulang</Text>
          </Pressable>
        </View>
      ) : null}
    </BottomSheetModal>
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
