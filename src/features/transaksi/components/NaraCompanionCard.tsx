import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Flame, Mic, Trophy } from 'lucide-react-native';
import { NaraMascot } from '@/components';
import { useRewardsWallet } from '@/features/assistant/hooks/useRewards';
import { resolveCompanionSummary } from '@/features/assistant/utils/naraCompanionHelpers';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';

interface NaraCompanionCardProps {
  onPressAskChat: (prompt?: string) => void;
  onPressVoice: () => void;
  onPressRewards: () => void;
}

const CARD_POKE_LINES = [
  'Ketuk "Tanya NARA" buat mulai ngobrol!',
  'Tahan tombol NARA di bawah untuk perintah suara!',
  'Semua angka keuangan dihitung akurat & butuh PIN!',
] as const;

const CARD_RADIUS = 28;
const NARA_SIZE = 140;
const NARA_TOP = spacing.xs;
const NARA_RIGHT = -spacing.sm;
const DISC_SIZE = 148;
/** Room kept free on the right of the text for NARA (its render is narrower than its box). */
const TEXT_CLEARANCE = 112;
const INK = colors.surfaceDark;

/**
 * Home companion card: a flat wondr-teal block with NARA standing on a lime blob in the
 * top-right corner, one line in NARA's own voice, a streak sticker and three actions.
 */
export function NaraCompanionCard({
  onPressAskChat,
  onPressVoice,
  onPressRewards,
}: NaraCompanionCardProps) {
  const user = useAuthStore((s) => s.user);
  const { data: rewardsWallet } = useRewardsWallet();

  const summary = useMemo(
    () =>
      resolveCompanionSummary({
        wallet: rewardsWallet,
        displayName: user?.displayName,
      }),
    [rewardsWallet, user?.displayName]
  );

  const questLabel = summary.activeQuestCount > 0 ? `${summary.activeQuestCount} misi` : 'Misi';

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        {/* Lime disc centred behind NARA: contrast on teal, clipped to the card's corner. */}
        <View pointerEvents="none" style={styles.blobClip}>
          <View style={styles.disc} />
        </View>

        <Pressable
          onPress={() => onPressAskChat()}
          style={({ pressed }) => [styles.textCol, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`Buka chat Sahabat Wondr. ${summary.headline}`}
        >
          <Text style={styles.greeting} numberOfLines={1}>
            {summary.greeting}
          </Text>
          {summary.streakDays && summary.streakDays > 0 ? (
            <View style={styles.sticker}>
              <Flame size={13} color={INK} />
              <Text style={styles.stickerText}>{summary.streakDays} hari beruntun</Text>
            </View>
          ) : null}
          <Text style={styles.headline} numberOfLines={3}>
            {summary.headline}
          </Text>
        </Pressable>

        <View style={styles.actions}>
          <Pressable
            onPress={() => onPressAskChat()}
            style={({ pressed }) => [styles.askBtn, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.askText}>Tanya NARA</Text>
          </Pressable>

          <Pressable
            onPress={onPressVoice}
            style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Pakai suara"
          >
            <Mic size={20} color={colors.bgPrimary} />
          </Pressable>

          <Pressable
            onPress={onPressRewards}
            style={({ pressed }) => [styles.questBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Buka ${questLabel}`}
          >
            <Trophy size={15} color={INK} />
            <Text style={styles.questText}>{questLabel}</Text>
          </Pressable>
        </View>
      </View>

      {/* Above the action row, on the lime blob. */}
      <View style={styles.naraSlot} pointerEvents="box-none">
        <NaraMascot
          variant="full"
          mood={summary.mood}
          pose={summary.pose}
          size={NARA_SIZE}
          backdrop="none"
          animated
          interactive
          pokeLines={CARD_POKE_LINES}
          accessibilityLabel="Maskot NARA interaktif di Beranda"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  card: {
    backgroundColor: colors.brandTeal,
    borderRadius: CARD_RADIUS,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  blobClip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: CARD_RADIUS,
    overflow: 'hidden',
  },
  disc: {
    position: 'absolute',
    width: DISC_SIZE,
    height: DISC_SIZE,
    borderRadius: DISC_SIZE / 2,
    // Same centre as NARA (see naraSlot): NARA_SIZE / 2 in from naraSlot's right/top.
    right: NARA_RIGHT + NARA_SIZE / 2 - DISC_SIZE / 2,
    top: NARA_TOP + NARA_SIZE / 2 - DISC_SIZE / 2,
    backgroundColor: colors.brandLime,
  },
  textCol: {
    paddingRight: TEXT_CLEARANCE,
    // Keeps the action row below NARA's feet even when there is no streak sticker.
    minHeight: NARA_SIZE - spacing.lg * 2,
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  greeting: {
    fontSize: 15,
    fontWeight: '700',
    color: INK,
  },
  sticker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.brandLime,
    transform: [{ rotate: '-4deg' }],
  },
  stickerText: {
    fontSize: 12,
    fontWeight: '800',
    color: INK,
  },
  headline: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
    color: INK,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  askBtn: {
    flexGrow: 1,
    height: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  askText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.bgPrimary,
  },
  micBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.bgPrimary,
  },
  questText: {
    fontSize: 14,
    fontWeight: '800',
    color: INK,
  },
  naraSlot: {
    position: 'absolute',
    top: NARA_TOP,
    right: NARA_RIGHT,
  },
  pressed: {
    opacity: 0.8,
  },
});
