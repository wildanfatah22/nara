import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Gift } from 'lucide-react-native';
import { NaraMascot, PrimaryButton } from '@/components';
import type { QuestItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

interface QuestCardProps {
  quest: QuestItem;
  isBusy?: boolean;
  onAccept: (questId: string) => void;
  onClaim: (questId: string) => void;
}

/** Above this many actions the stamp slots get too small; the quest falls back to a meter. */
const MAX_STAMPS = 10;
/** Small fixed tilts so the stamps look pressed by hand, not drawn by a grid. */
const STAMP_TILTS = [-8, 5, -3, 7, -6, 4, -2, 6, -7, 3];

function statusLabel(quest: QuestItem): string {
  if (quest.status === 'OFFERED') return 'Tawaran baru';
  if (quest.status === 'CLAIMED') return 'Sudah diklaim';
  if (quest.status === 'EXPIRED') return 'Sudah berakhir';
  if (quest.claimable) return 'Siap diklaim';
  return `Sisa ${quest.remainingDays} hari`;
}

/**
 * A quest as a stamp card: every healthy action (transfer, QRIS, top-up) earns one NARA stamp.
 * Spend-cap quests show a meter against their limit instead.
 */
export function QuestCard({ quest, isBusy = false, onAccept, onClaim }: QuestCardProps) {
  const isActionCount = quest.questType === 'ACTION_COUNT';
  const targetCount = Math.max(quest.targetCount ?? 1, 1);
  const currentCount = Math.min(quest.currentCount ?? 0, targetCount);
  const canClaim = quest.claimable;
  // Meter colour: still on track, even when the claim has to wait for the period to end.
  const onTrack = isActionCount ? currentCount >= targetCount : quest.currentSpend <= quest.targetLimit;
  const waitLabel = isActionCount
    ? 'Target belum tercapai'
    : onTrack
      ? 'Klaim setelah periode selesai'
      : 'Batas terlampaui';

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{quest.title}</Text>
        <Text style={styles.status}>{statusLabel(quest)}</Text>
      </View>
      <Text style={styles.desc}>{quest.description}</Text>

      {isActionCount && targetCount <= MAX_STAMPS ? (
        <StampRow current={currentCount} target={targetCount} />
      ) : isActionCount ? (
        <Meter
          ratio={currentCount / targetCount}
          isGood={onTrack}
          label={`${currentCount} dari ${targetCount} aksi`}
        />
      ) : (
        <Meter
          ratio={quest.currentSpend / Math.max(quest.targetLimit, 1)}
          isGood={onTrack}
          label={`${formatIDR(quest.currentSpend)} dari batas ${formatIDR(quest.targetLimit)}`}
        />
      )}

      <View style={styles.rewardRow}>
        <Gift size={14} color={colors.brandOrangeDark} />
        <Text style={styles.rewardText}>
          Hadiah: {quest.rewardBadgeTitle} dan {quest.rewardVoucherTitle}
        </Text>
      </View>

      {quest.status === 'OFFERED' ? (
        <PrimaryButton
          label="Terima quest"
          disabled={isBusy}
          onPress={() => onAccept(quest.id)}
          style={styles.cta}
        />
      ) : quest.status === 'ACTIVE' || quest.status === 'COMPLETED' ? (
        <PrimaryButton
          label={canClaim ? 'Klaim hadiah' : waitLabel}
          disabled={isBusy || !canClaim}
          onPress={() => onClaim(quest.id)}
          style={[styles.cta, canClaim && styles.claimBtn]}
        />
      ) : quest.status === 'EXPIRED' ? (
        <Text style={styles.expiredText}>Quest ini sudah berakhir tanpa hadiah.</Text>
      ) : (
        <View style={styles.claimedRow}>
          <CheckCircle2 size={16} color={colors.incomeGreen} />
          <Text style={styles.claimedText}>Badge dan voucher sudah masuk dompetmu</Text>
        </View>
      )}
    </View>
  );
}

function StampRow({ current, target }: { current: number; target: number }) {
  return (
    <View
      style={styles.stampRow}
      accessible
      accessibilityLabel={`${current} dari ${target} stempel terkumpul`}
    >
      <View style={styles.stamps}>
        {Array.from({ length: target }, (_, index) =>
          index < current ? (
            <View
              key={index}
              style={[
                styles.stamp,
                styles.stampFilled,
                { transform: [{ rotate: `${STAMP_TILTS[index % STAMP_TILTS.length]}deg` }] },
              ]}
            >
              <NaraMascot variant="head" size={24} />
            </View>
          ) : (
            <View key={index} style={[styles.stamp, styles.stampEmpty]}>
              <Text style={styles.stampNumber}>{index + 1}</Text>
            </View>
          )
        )}
      </View>
      <Text style={styles.stampCount}>
        {current} dari {target}
      </Text>
    </View>
  );
}

function Meter({ ratio, isGood, label }: { ratio: number; isGood: boolean; label: string }) {
  const width = `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%` as const;
  return (
    <View style={styles.meter}>
      <Text style={styles.meterLabel}>{label}</Text>
      <View style={styles.meterTrack}>
        <View
          style={[
            styles.meterFill,
            { width, backgroundColor: isGood ? colors.incomeGreen : colors.expenseCoral },
          ]}
        />
      </View>
    </View>
  );
}

const STAMP_SIZE = 34;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    flex: 1,
  },
  status: {
    ...typography.captionMedium,
    color: colors.textSecondary,
    marginTop: 3,
  },
  desc: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  stampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  stamps: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  stamp: {
    width: STAMP_SIZE,
    height: STAMP_SIZE,
    borderRadius: STAMP_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampFilled: {
    backgroundColor: colors.tileOrange,
    borderWidth: 1.5,
    borderColor: colors.brandOrange,
  },
  stampEmpty: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dotInactive,
  },
  stampNumber: {
    ...typography.micro,
    color: colors.textMuted,
  },
  stampCount: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  meter: {
    gap: 6,
    marginTop: spacing.xs,
  },
  meterLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  meterTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 4,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rewardText: {
    ...typography.caption,
    color: colors.textPrimary,
    flex: 1,
  },
  cta: {
    height: 42,
    marginTop: spacing.xs,
  },
  claimBtn: {
    backgroundColor: colors.brandLime,
  },
  claimedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingVertical: spacing.xs,
  },
  claimedText: {
    ...typography.captionMedium,
    color: colors.incomeGreen,
    fontWeight: '700',
  },
  expiredText: {
    ...typography.captionMedium,
    color: colors.textSecondary,
    paddingVertical: spacing.xs,
  },
});
