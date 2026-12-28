import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { ENV } from '@/config/env';
import {
  MAX_VOICE_DURATION_SEC,
  getRecordingCountdown,
  recordedDurationSec,
} from '../utils/voiceRecording';

// AAC tuned for speech (16 kHz mono, 24 kbps): the .m4a is 5-8x smaller, so STT uploads fast.
const SPEECH_RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 24000,
};

const MOCK_AUDIO_URI = 'file://voice-command.m4a';

export type RecorderStep =
  'PREPARING' | 'RECORDING' | 'PERMISSION_DENIED' | 'ERROR' | 'SIMULATE_TRANSCRIPT';

export interface VoiceRecordingResult {
  audioUri: string;
  durationSec: number;
  simulatedTranscript?: string;
}

interface UseVoiceRecorderParams {
  visible: boolean;
  onClose: () => void;
  onSubmitVoice: (result: VoiceRecordingResult) => void;
}

/**
 * Microphone side of the voice modal: permission, recording, the 30 s auto-stop and handing the
 * file to the chat. In mock mode it stops at a "pick the transcript" step instead of uploading.
 */
export function useVoiceRecorder({ visible, onClose, onSubmitVoice }: UseVoiceRecorderParams) {
  const audioRecorder = useAudioRecorder(SPEECH_RECORDING_OPTIONS);
  const recorderState = useAudioRecorderState(audioRecorder, 150);

  const [step, setStep] = useState<RecorderStep>('PREPARING');
  const [errorMessage, setErrorMessage] = useState('');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturedDurationSec, setCapturedDurationSec] = useState(1);
  const [pulseAnim] = useState(() => new Animated.Value(1));

  // Async recorder steps check this to bail out if the modal closed meanwhile.
  const visibleRef = useRef(visible);
  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);
  const isStoppingRef = useRef(false);

  useEffect(() => {
    if (step !== 'RECORDING') {
      pulseAnim.setValue(1);
      return;
    }
    const pulse = (toValue: number) =>
      Animated.timing(pulseAnim, {
        toValue,
        duration: 620,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([pulse(1.18), pulse(1)]));
    loop.start();
    return () => loop.stop();
  }, [pulseAnim, step]);

  const safeStopRecorder = useCallback(async () => {
    try {
      if (audioRecorder.isRecording) await audioRecorder.stop();
    } catch {
      // Cleanup failure is harmless.
    }
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    } catch {
      // Audio mode reset failure is harmless.
    }
  }, [audioRecorder]);

  const startRecording = useCallback(async () => {
    setStep('PREPARING');
    setErrorMessage('');
    setCapturedUri(null);
    isStoppingRef.current = false;

    try {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!visibleRef.current) return;
      if (!granted) {
        setStep('PERMISSION_DENIED');
        return;
      }

      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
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

  const cancel = useCallback(async () => {
    await safeStopRecorder();
    onClose();
  }, [onClose, safeStopRecorder]);

  const stopAndSend = useCallback(async () => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;

    const durationSec = recordedDurationSec(
      recorderState.durationMillis || audioRecorder.currentTime * 1000
    );

    try {
      if (audioRecorder.isRecording) await audioRecorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    } catch {
      // Carry on with whatever URI exists; the check below handles a missing one.
    }

    const recordedUri = audioRecorder.uri ?? recorderState.url ?? null;
    if (!recordedUri && !ENV.USE_MOCK_API) {
      setErrorMessage('File rekaman suara tidak ditemukan di perangkat. Coba rekam ulang ya.');
      setStep('ERROR');
      isStoppingRef.current = false;
      return;
    }

    const audioUri = recordedUri ?? MOCK_AUDIO_URI;
    setCapturedDurationSec(durationSec);
    setCapturedUri(audioUri);
    isStoppingRef.current = false;

    if (ENV.USE_MOCK_API) {
      setStep('SIMULATE_TRANSCRIPT');
      return;
    }
    onClose();
    onSubmitVoice({ audioUri, durationSec });
  }, [audioRecorder, onClose, onSubmitVoice, recorderState.durationMillis, recorderState.url]);

  /** Mock mode only: sends the recording with the transcript the user picked or typed. */
  const sendSimulated = useCallback(
    (transcriptText: string) => {
      const cleaned = transcriptText.trim();
      if (!cleaned) return;
      onClose();
      onSubmitVoice({
        audioUri: capturedUri ?? MOCK_AUDIO_URI,
        durationSec: capturedDurationSec,
        simulatedTranscript: cleaned,
      });
    },
    [capturedDurationSec, capturedUri, onClose, onSubmitVoice]
  );

  // Stop and send automatically once the recording hits the limit.
  const autoStop = useEffectEvent(() => {
    void stopAndSend();
  });
  // step stays RECORDING after send/cancel closes the modal, so gate on visible too or the timer
  // fires later and re-sends (or sends a cancelled) recording.
  useEffect(() => {
    if (!visible || step !== 'RECORDING') return;
    const timer = setTimeout(autoStop, MAX_VOICE_DURATION_SEC * 1000);
    return () => clearTimeout(timer);
  }, [step, visible]);

  const liveSeconds = Math.floor(
    (recorderState.durationMillis || audioRecorder.currentTime * 1000) / 1000
  );

  return {
    step,
    errorMessage,
    capturedDurationSec,
    liveSeconds,
    countdown: getRecordingCountdown(liveSeconds),
    pulseAnim,
    startRecording,
    cancel,
    stopAndSend,
    sendSimulated,
  };
}
