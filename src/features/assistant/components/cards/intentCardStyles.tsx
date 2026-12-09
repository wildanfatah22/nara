import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NaraMascot } from '@/components';
import type { AssistantPayload } from '@/services/api/types';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { mapAssistantPayloadToNara } from '../../utils/naraStateMapper';

export function IntentNaraBanner({
  payload,
  fullBody = false,
}: {
  payload: AssistantPayload;
  fullBody?: boolean;
}) {
  const reaction = mapAssistantPayloadToNara(payload);
  return (
    <View style={intentCardStyles.naraBanner}>
      <NaraMascot
        variant={fullBody ? 'full' : 'head'}
        mood={reaction.mood}
        pose={reaction.pose}
        prop={reaction.prop}
        size={fullBody ? 76 : 42}
        backdrop="ivory"
      />
      <Text style={intentCardStyles.naraBannerText}>{reaction.captionHint}</Text>
    </View>
  );
}

export const intentCardStyles = StyleSheet.create({
  intentCard: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    gap: spacing.xs + 2,
    marginTop: spacing.xs,
  },
  /** Groups a card's details so a screen reader reads them as one summary. */
  summaryGroup: {
    gap: spacing.xs + 2,
  },
  cardEyebrow: {
    ...typography.micro,
    color: colors.brandOrangeDark,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cardTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  cardSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.bgSecondary,
    marginVertical: spacing.xs,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  kvLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  kvVal: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  kvLabelBold: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  kvValBold: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.dangerSurface,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    marginTop: spacing.xs,
  },
  warningText: {
    ...typography.caption,
    color: colors.expenseCoral,
    flex: 1,
    lineHeight: 17,
  },
  cardCta: {
    marginTop: spacing.sm,
    height: 44,
  },
  carousel: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  candidateCard: {
    width: 178,
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    gap: spacing.xs,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.infoMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.captionMedium,
    color: colors.tealInk,
    fontWeight: '700',
  },
  candName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  candBank: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  selectPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandTeal,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
  },
  selectPillText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  altList: {
    marginTop: spacing.sm,
    gap: spacing.xs + 2,
  },
  altHeading: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  altBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.infoMint,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
  },
  altBtnText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  multiList: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  multiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
  },
  multiLeft: {
    flex: 1,
    gap: 2,
  },
  mutationTotal: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  txList: {
    marginTop: spacing.sm,
    gap: spacing.xs + 2,
  },
  txHeader: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
    gap: spacing.sm,
  },
  txLeft: {
    flex: 1,
    gap: 1,
  },
  txTitle: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  txDate: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  txRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  txAmount: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  splitList: {
    gap: spacing.sm,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  selfAvatar: {
    backgroundColor: colors.brandLime,
  },
  splitInfo: {
    flex: 1,
    gap: 1,
  },
  splitName: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  splitShare: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  anomalyList: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  anomalyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  anomalyLeft: {
    flex: 1,
    gap: 2,
  },
  anomalyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  spikeBadge: {
    backgroundColor: colors.dangerSurface,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  spikeBadgeText: {
    ...typography.micro,
    color: colors.expenseCoral,
    fontWeight: '700',
  },
  deltaText: {
    ...typography.captionMedium,
    color: colors.expenseCoral,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  naraBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: naraColors.ivory,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
  },
  naraBannerText: {
    ...typography.captionMedium,
    color: naraColors.navy,
    flex: 1,
  },
});
