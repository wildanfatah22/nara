import { act, renderHook } from "@testing-library/react-native";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { useVoiceRecorder } from "../useVoiceRecorder";

const mockRecorder = {
  isRecording: false,
  uri: "file://take.m4a" as string | null,
  currentTime: 2,
  prepareToRecordAsync: jest.fn(async () => {}),
  record: jest.fn(() => {
    mockRecorder.isRecording = true;
  }),
  stop: jest.fn(async () => {
    mockRecorder.isRecording = false;
  }),
};

jest.mock("expo-audio", () => ({
  RecordingPresets: { HIGH_QUALITY: {} },
  requestRecordingPermissionsAsync: async () => ({ granted: true }),
  setAudioModeAsync: async () => {},
  useAudioRecorder: () => mockRecorder,
  useAudioRecorderState: () => ({ durationMillis: 2000, url: null }),
}));
jest.mock("@/config/env", () => ({ ENV: { USE_MOCK_API: false } }));

beforeEach(() => {
  jest.useFakeTimers();
  mockRecorder.isRecording = false;
});
afterEach(() => {
  jest.useRealTimers();
});

describe("useVoiceRecorder", () => {
  it("sends a recording once, even after the 30 s auto-stop would have fired", async () => {
    const onSubmitVoice = jest.fn();
    const { result, rerender } = await renderHook(
      ({ visible }: { visible: boolean }) =>
        useVoiceRecorder({ visible, onClose: () => {}, onSubmitVoice }),
      { initialProps: { visible: true } },
    );
    await act(async () => {});
    expect(result.current.step).toBe("RECORDING");

    await act(async () => {
      await result.current.stopAndSend();
    });
    await rerender({ visible: false });
    await act(async () => {
      jest.advanceTimersByTime(31_000);
    });

    expect(onSubmitVoice).toHaveBeenCalledTimes(1);
  });

  it("never sends a cancelled recording", async () => {
    const onSubmitVoice = jest.fn();
    const { result, rerender } = await renderHook(
      ({ visible }: { visible: boolean }) =>
        useVoiceRecorder({ visible, onClose: () => {}, onSubmitVoice }),
      { initialProps: { visible: true } },
    );
    await act(async () => {});
    await act(async () => {
      await result.current.cancel();
    });
    await rerender({ visible: false });
    await act(async () => {
      jest.advanceTimersByTime(31_000);
    });

    expect(onSubmitVoice).not.toHaveBeenCalled();
  });
});
