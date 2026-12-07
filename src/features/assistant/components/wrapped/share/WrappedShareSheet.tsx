import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Download, EyeOff, Lock, Share2 } from 'lucide-react-native';
import { BottomSheetModal } from '@/components';
import type { WondrWrappedData } from '@/services/api/types';
import { colors, radius, spacing } from '@/theme';
import { useWrappedCardExport } from '../../../hooks/useWrappedCardExport';
import {
  buildShareCardContent,
  buildWrappedShareLines,
  flattenShareCardText,
} from '../../../utils/wrappedPresentation';
import { WRAPPED_SLIDE_THEMES, type WrappedSlideKey } from '../wrappedTheme';
import {
  STORY_CARD_HEIGHT,
  STORY_CARD_WIDTH,
  WrappedStoryCard,
  type StoryCardElement,
} from './WrappedStoryCard';

const PREVIEW_SCALE = 0.55;

interface WrappedShareSheetProps {
  /** Slide to build the card for; `null` keeps the sheet closed. */
  slideKey: WrappedSlideKey | null;
  data: WondrWrappedData;
  hideSensitive: boolean;
  onToggleHideSensitive: (value: boolean) => void;
  onClose: () => void;
}

/** Bottom sheet: card preview + privacy switch + "Bagikan ke Story" / "Unduh". */
export function WrappedShareSheet({
  slideKey,
  data,
  hideSensitive,
  onToggleHideSensitive,
  onClose,
}: WrappedShareSheetProps) {
  const cardRef = useRef<StoryCardElement>(null);
  const visible = slideKey !== null;
  const key: WrappedSlideKey = slideKey ?? 'share';
  const theme = WRAPPED_SLIDE_THEMES[key];

  const content = useMemo(
    () => buildShareCardContent(key, data, hideSensitive),
    [data, hideSensitive, key]
  );

  const getFallbackText = useCallback(
    () => buildWrappedShareLines(data, hideSensitive).join('\n'),
    [data, hideSensitive]
  );

  const { status, isBusy, shareCard, saveCard, openSettings, resetStatus } = useWrappedCardExport({
    cardRef,
    getFallbackText,
  });

  // Fresh status each time the sheet opens or the card changes.
  useEffect(() => {
    resetStatus();
  }, [hideSensitive, key, resetStatus, visible]);

  const handleClose = () => {
    if (!isBusy) onClose();
  };

  return (
    <BottomSheetModal visible={visible} onClose={handleClose}>
      {/* Full-size copy rendered off-screen; this one is captured, not the scaled preview. */}
      <View pointerEvents="none" style={styles.offscreen} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <WrappedStoryCard ref={cardRef} content={content} theme={theme} periodLabel={data.periodLabel} />
      </View>

      <Text style={styles.title}>Bagikan kartu Wrapped</Text>
      <Text style={styles.subtitle}>Gambar dibuat di HP-mu, siap untuk Story atau galeri.</Text>

      <View style={styles.previewRow}>
        <View
          style={styles.previewFrame}
          accessible
          accessibilityLabel={`Pratinjau kartu: ${flattenShareCardText(content)}`}
        >
          <View style={styles.previewScaler}>
            <WrappedStoryCard content={content} theme={theme} periodLabel={data.periodLabel} />
          </View>
        </View>
      </View>

      <View style={styles.privacyCard}>
        <View style={styles.privacyLeft}>
          {hideSensitive ? (
            <EyeOff size={18} color={colors.brandTealPressed} />
          ) : (
            <Lock size={18} color={colors.warningAmber} />
          )}
          <View style={styles.privacyTextWrap}>
            <Text style={styles.privacyTitle}>Sembunyikan nominal & nama</Text>
            <Text style={styles.privacySub}>Aktif otomatis agar aman saat dibagikan (UU PDP)</Text>
          </View>
        </View>
        <Switch
          value={hideSensitive}
          onValueChange={onToggleHideSensitive}
          disabled={isBusy}
          trackColor={{ false: colors.borderLight, true: colors.brandTealPressed }}
          thumbColor={colors.bgPrimary}
          accessibilityLabel="Sembunyikan nominal dan nama"
        />
      </View>

      {status.kind !== 'idle' ? (
        <View style={styles.statusRow} accessibilityLiveRegion="polite">
          {status.kind === 'busy' ? <ActivityIndicator size="small" color={colors.brandOrange} /> : null}
          <Text
            style={[
              styles.statusText,
              status.kind === 'success' && styles.statusSuccess,
              status.kind === 'error' && styles.statusError,
            ]}
          >
            {status.message}
          </Text>
          {status.kind === 'error' && status.canOpenSettings ? (
            <Pressable onPress={openSettings} accessibilityRole="button" hitSlop={8}>
              <Text style={styles.settingsLink}>Buka Pengaturan</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          onPress={() => void saveCard()}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel="Unduh kartu ke galeri"
          style={({ pressed }) => [
            styles.actionBtn,
            styles.secondaryBtn,
            pressed && styles.pressed,
            isBusy && styles.disabled,
          ]}
        >
          <Download size={18} color={colors.textPrimary} />
          <Text style={styles.secondaryLabel}>Unduh</Text>
        </Pressable>
        <Pressable
          onPress={() => void shareCard()}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel="Bagikan kartu ke Story"
          style={({ pressed }) => [
            styles.actionBtn,
            styles.primaryBtn,
            pressed && styles.pressed,
            isBusy && styles.disabled,
          ]}
        >
          <Share2 size={18} color={colors.bgPrimary} />
          <Text style={styles.primaryLabel}>Bagikan ke Story</Text>
        </Pressable>
      </View>
    </BottomSheetModal>
  );
}

const PREVIEW_WIDTH = STORY_CARD_WIDTH * PREVIEW_SCALE;
const PREVIEW_HEIGHT = STORY_CARD_HEIGHT * PREVIEW_SCALE;

const styles = StyleSheet.create({
  offscreen: {
    position: 'absolute',
    top: 0,
    left: -10000,
    width: STORY_CARD_WIDTH,
    height: STORY_CARD_HEIGHT,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  previewRow: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  previewFrame: {
    width: PREVIEW_WIDTH,
    height: PREVIEW_HEIGHT,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  previewScaler: {
    width: STORY_CARD_WIDTH,
    height: STORY_CARD_HEIGHT,
    transformOrigin: 'top left',
    transform: [{ scale: PREVIEW_SCALE }],
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.infoMint,
  },
  privacyLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  privacyTextWrap: {
    flex: 1,
    gap: 2,
  },
  privacyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  privacySub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  statusText: {
    fontSize: 13,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  statusSuccess: {
    color: colors.incomeGreen,
    fontWeight: '700',
  },
  statusError: {
    color: colors.expenseCoral,
  },
  settingsLink: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.brandOrange,
    textDecorationLine: 'underline',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    height: 50,
    borderRadius: radius.pill,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: colors.headerGray,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  primaryBtn: {
    flex: 1.6,
    backgroundColor: colors.brandOrange,
  },
  secondaryLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  primaryLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.bgPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
});
