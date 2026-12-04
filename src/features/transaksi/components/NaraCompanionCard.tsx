import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Mic, Send, Trophy } from 'lucide-react-native';
import { NaraMascot } from '@/components';
import { useRewardsWallet } from '@/features/assistant/hooks/useSahabatWondr';
import { resolveCompanionSummary } from '@/features/assistant/utils/naraCompanionHelpers';
import { useAuthStore } from '@/store/authStore';
import { colors, naraColors, radius, spacing, typography } from '@/theme';

interface NaraCompanionCardProps {
  onPressAskChat: (prompt?: string) => void;
  onPressVoice: () => void;
  onPressRewards: () => void;
}

const CARD_POKE_LINES = [
  'Ketuk chip di bawah untuk mulai cepat!',
  'Tahan tombol Sahabat di bawah untuk perintah suara!',
  'Semua angka keuangan dihitung akurat & butuh PIN!',
] as const;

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

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <NaraMascot
          variant="full"
          mood={summary.mood}
          pose={summary.pose}
          prop={summary.prop}
          size={84}
          backdrop="white"
          animated
          interactive
          pokeLines={CARD_POKE_LINES}
          accessibilityLabel="Maskot NARA interaktif di Beranda"
        />

        <Pressable
          onPress={() => onPressAskChat()}
          style={({ pressed }) => [styles.textCol, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Buka chat Sahabat Wondr"
        >
          <View style={styles.eyebrowRow}>
            <Text style={styles.eyebrow}>SAHABAT WONDR · NARA</Text>
            <ChevronRight size={14} color={naraColors.orangeTextOnIvory} />
          </View>
          <Text style={styles.greeting} numberOfLines={1}>
            {summary.greeting}
          </Text>
          <Text style={styles.statusLine} numberOfLines={2}>
            {summary.statusLine}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        <Pressable
          onPress={() => onPressAskChat('Transfer ke Siti 200rb')}
          style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
        >
          <Send size={13} color={naraColors.navy} />
          <Text style={styles.chipText}>Transfer Chat</Text>
        </Pressable>

        <Pressable
          onPress={onPressVoice}
          style={({ pressed }) => [styles.chip, styles.chipVoice, pressed && styles.pressed]}
        >
          <Mic size={13} color={naraColors.orangeTextOnIvory} />
          <Text style={styles.chipText}>Pakai Suara</Text>
        </Pressable>

        <Pressable
          onPress={onPressRewards}
          style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
        >
          <Trophy size={13} color={naraColors.turquoiseDeep} />
          <Text style={styles.chipText}>Cek Misi</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: naraColors.ivory,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
    padding: spacing.md,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  textCol: {
    flex: 1,
    gap: 3,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    ...typography.micro,
    color: naraColors.orangeTextOnIvory,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  greeting: {
    ...typography.h3,
    color: naraColors.navy,
  },
  statusLine: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  chipsRow: {
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  chipVoice: {
    backgroundColor: colors.tileOrange,
    borderColor: naraColors.orange,
  },
  chipText: {
    ...typography.captionMedium,
    color: naraColors.navy,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
