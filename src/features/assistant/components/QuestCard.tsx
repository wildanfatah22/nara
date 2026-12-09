import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Award, CheckCircle2, Ticket, Trophy } from 'lucide-react-native';
import { PrimaryButton } from '@/components';
import type { QuestItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

interface QuestCardProps {
  quest: QuestItem;
  isBusy?: boolean;
  onAccept: (questId: string) => void;
  onClaim: (questId: string) => void;
}

export function QuestCard({
  quest,
  isBusy = false,
  onAccept,
  onClaim,
}: QuestCardProps) {
  const isActionCount = quest.questType === 'ACTION_COUNT';
  const targetCount = Math.max(quest.targetCount ?? 1, 1);
  const currentCount = quest.currentCount ?? 0;
  const ratio = isActionCount
    ? Math.min(1, currentCount / targetCount)
    : Math.min(1, quest.currentSpend / Math.max(quest.targetLimit, 1));
  const canClaim = isActionCount
    ? currentCount >= targetCount
    : quest.currentSpend <= quest.targetLimit;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.eyebrowPill}>
          <Trophy size={12} color={colors.brandOrangeDark} />
          <Text style={styles.eyebrowText}>
            {quest.status === 'OFFERED'
              ? 'TAWARAN QUEST'
              : quest.status === 'CLAIMED'
                ? 'SELESAI & DIKLAIM'
                : `AKTIF · SISA ${quest.remainingDays} HARI`}
          </Text>
        </View>
      </View>

      <Text style={styles.title}>{quest.title}</Text>
      <Text style={styles.desc}>{quest.description}</Text>

      {/* Progress Bar */}
      <View style={styles.progressSection}>
        <View style={styles.progressLabels}>
          <Text style={styles.progressText}>
            {isActionCount
              ? `Progres ${currentCount} aktivitas`
              : `Terpakai ${formatIDR(quest.currentSpend)}`}
          </Text>
          <Text style={styles.progressLimit}>
            {isActionCount
              ? `Target ${targetCount} aktivitas`
              : `Batas ${formatIDR(quest.targetLimit)}`}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(ratio * 100)}%`,
                backgroundColor: canClaim ? colors.incomeGreen : colors.expenseCoral,
              },
            ]}
          />
        </View>
      </View>

      {/* Rewards Preview */}
      <View style={styles.rewardsRow}>
        <View style={styles.rewardTag}>
          <Award size={13} color={colors.brandPurple} />
          <Text style={styles.rewardText}>{quest.rewardBadgeTitle}</Text>
        </View>
        <View style={styles.rewardTag}>
          <Ticket size={13} color={colors.brandOrangeDark} />
          <Text style={styles.rewardText}>{quest.rewardVoucherTitle}</Text>
        </View>
      </View>

      {quest.status === 'OFFERED' ? (
        <PrimaryButton
          label="Terima Quest"
          disabled={isBusy}
          onPress={() => onAccept(quest.id)}
          style={styles.cta}
        />
      ) : quest.status === 'ACTIVE' || quest.status === 'COMPLETED' ? (
        <PrimaryButton
          label={
            canClaim
              ? 'Klaim Reward'
              : isActionCount
                ? 'Target Belum Tercapai'
                : 'Target Terlampaui'
          }
          disabled={isBusy || !canClaim}
          onPress={() => onClaim(quest.id)}
          style={[styles.cta, canClaim && styles.claimBtn]}
        />
      ) : (
        <View style={styles.claimedPill}>
          <CheckCircle2 size={16} color={colors.incomeGreen} />
          <Text style={styles.claimedText}>Badge &amp; Voucher sudah diklaim</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.tileOrange,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  eyebrowText: {
    ...typography.micro,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  desc: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  progressSection: {
    gap: 4,
    marginTop: 2,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  progressLimit: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  rewardsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  rewardTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.bgSecondary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  rewardText: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  cta: {
    height: 42,
    marginTop: spacing.xs,
  },
  claimBtn: {
    backgroundColor: colors.brandLime,
  },
  claimedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.infoMint,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
  },
  claimedText: {
    ...typography.captionMedium,
    color: colors.incomeGreen,
    fontWeight: '700',
  },
});
