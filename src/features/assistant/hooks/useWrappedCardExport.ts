import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Linking, Share } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import type { StoryCardElement } from '../components/wrapped/share/WrappedStoryCard';

/** Output size of the story image (9:16, Instagram/WhatsApp story resolution). */
const STORY_IMAGE_WIDTH = 1080;
const STORY_IMAGE_HEIGHT = 1920;

export type CardExportStatus =
  | { kind: 'idle' }
  | { kind: 'busy'; message: string }
  | { kind: 'success'; message: string }
  | { kind: 'error'; message: string; canOpenSettings?: boolean };

interface UseWrappedCardExportOptions {
  /** Ref to the full-size (unscaled) card that gets captured. */
  cardRef: RefObject<StoryCardElement | null>;
  /** Text fallback when the device cannot share files. */
  getFallbackText: () => string;
}

/**
 * Turns the Wrapped story card into a PNG on the device, then shares it via the system
 * share sheet or saves it to the gallery. Nothing leaves the phone except what the user
 * picks in the share sheet; the temp file is released after each action.
 */
export function useWrappedCardExport({ cardRef, getFallbackText }: UseWrappedCardExportOptions) {
  const [status, setStatus] = useState<CardExportStatus>({ kind: 'idle' });
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const safeSetStatus = useCallback((next: CardExportStatus) => {
    if (mountedRef.current) setStatus(next);
  }, []);

  const capture = useCallback(async () => {
    if (!cardRef.current) throw new Error('CARD_NOT_READY');
    return captureRef(cardRef, {
      format: 'png',
      quality: 1,
      width: STORY_IMAGE_WIDTH,
      height: STORY_IMAGE_HEIGHT,
      result: 'tmpfile',
    });
  }, [cardRef]);

  const runExclusive = useCallback(
    async (busyMessage: string, task: (uri: string) => Promise<void>) => {
      if (busyRef.current) return;
      busyRef.current = true;
      safeSetStatus({ kind: 'busy', message: busyMessage });
      let uri: string | null = null;
      try {
        uri = await capture();
        await task(uri);
      } catch {
        safeSetStatus({
          kind: 'error',
          message: 'Gambar belum berhasil dibuat. Coba lagi sebentar lagi, ya.',
        });
      } finally {
        if (uri) releaseCapture(uri);
        busyRef.current = false;
      }
    },
    [capture, safeSetStatus]
  );

  const shareCard = useCallback(async () => {
    const canShareFile = await Sharing.isAvailableAsync().catch(() => false);
    if (!canShareFile) {
      if (busyRef.current) return;
      await Share.share({ message: getFallbackText() }).catch(() => undefined);
      return;
    }

    await runExclusive('Menyiapkan gambar…', async (uri) => {
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        UTI: 'public.png',
        dialogTitle: 'Bagikan wondr Wrapped',
      });
      safeSetStatus({ kind: 'idle' });
    });
  }, [getFallbackText, runExclusive, safeSetStatus]);

  const saveCard = useCallback(async () => {
    if (busyRef.current) return;

    const permission = await requestPermissionsAsync(true, ['photo']).catch(() => null);
    if (!permission?.granted) {
      safeSetStatus({
        kind: 'error',
        message: 'Izin galeri belum diberikan. Aktifkan izin foto untuk wondr di Pengaturan.',
        canOpenSettings: permission ? !permission.canAskAgain : false,
      });
      return;
    }

    await runExclusive('Menyimpan ke galeri…', async (uri) => {
      await Asset.create(uri);
      safeSetStatus({ kind: 'success', message: 'Tersimpan di galeri.' });
    });
  }, [runExclusive, safeSetStatus]);

  const openSettings = useCallback(() => {
    void Linking.openSettings().catch(() => undefined);
  }, []);

  const resetStatus = useCallback(() => safeSetStatus({ kind: 'idle' }), [safeSetStatus]);

  return {
    status,
    isBusy: status.kind === 'busy',
    shareCard,
    saveCard,
    openSettings,
    resetStatus,
  };
}
