import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Mic, RotateCcw } from 'lucide-react-native';
import { NaraMascot } from '@/components';
import type { QuestItem } from '@/services/api/types';
import { colors, interaction, naraColors, radius, spacing, typography } from '@/theme';
import type { ChatMessageItem } from '../../hooks/useAssistantChat';
import type { AssistantCardActions } from '../../hooks/useAssistantCardActions';
import { getFollowUpChipsForIntent, type NaraFollowUpChip } from '../../utils/naraCompanionHelpers';
import type { AssistantSuggestions } from '../../utils/quickPrompts';
import { mapAssistantPayloadToNara } from '../../utils/naraStateMapper';
import { describeChatMessage } from '../../utils/chatAccessibility';
import { AssistantIntentCards } from '../AssistantIntentCards';

interface ChatBubbleProps {
  item: ChatMessageItem;
  /** Follow-up chips and "Coba lagi" only show under the latest assistant reply while idle. */
  showFollowUps: boolean;
  /** The user's own recipient / e-wallet, used to fill the follow-up chips. */
  suggestions: AssistantSuggestions;
  cardActions: AssistantCardActions;
  liveQuests?: QuestItem[];
  isActionBusy: boolean;
  onFollowUpChip: (chip: NaraFollowUpChip) => void;
  onRetry: (messageId: string) => void;
}

/** One chat message: NARA avatar + bubble, optional action card and follow-up chips. */
export const ChatBubble = memo(function ChatBubble({
  item,
  showFollowUps,
  suggestions,
  cardActions,
  liveQuests,
  isActionBusy,
  onFollowUpChip,
  onRetry,
}: ChatBubbleProps) {
  const isUser = item.sender === 'USER';
  const payload = isUser ? null : (item.response?.payload ?? null);
  const followUpChips =
    !isUser && showFollowUps
      ? getFollowUpChipsForIntent(item.response?.intentType, suggestions)
      : [];
  const canRetry = !isUser && showFollowUps && Boolean(item.retry);

  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowBot]}>
      {!isUser ? (
        <View style={styles.avatar} importantForAccessibility="no-hide-descendants">
          <NaraMascot
            variant="head"
            mood={
              mapAssistantPayloadToNara(item.response?.payload, {
                intentType: item.response?.intentType,
              }).mood
            }
            size={payload ? 40 : 32}
            backdrop="ivory"
          />
        </View>
      ) : null}

      <View style={[styles.wrap, isUser ? styles.wrapUser : styles.wrapBot]}>
        <View
          style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleBot]}
          accessible
          accessibilityLabel={describeChatMessage(item)}
        >
          {isUser && item.isVoice ? (
            <View style={styles.voiceTag}>
              <Mic size={12} color={colors.brandLime} />
              <Text style={styles.voiceTagText}>
                Pesan Suara{item.voiceDurationSec ? ` · ${item.voiceDurationSec} dtk` : ''}
              </Text>
            </View>
          ) : null}
          <Text style={[styles.text, isUser && styles.textUser]}>{item.text}</Text>
        </View>

        {payload && item.response ? (
          <AssistantIntentCards
            payload={payload}
            intentId={item.response.intentId}
            liveQuests={liveQuests}
            isActionBusy={isActionBusy}
            {...cardActions}
          />
        ) : null}

        {canRetry ? (
          <Pressable
            onPress={() => onRetry(item.id)}
            style={({ pressed }) => [styles.retryBtn, pressed && interaction.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Kirim ulang pesan terakhir"
          >
            <RotateCcw size={14} color={colors.tealInk} />
            <Text style={styles.retryText}>Coba lagi</Text>
          </Pressable>
        ) : null}

        {followUpChips.length > 0 ? (
          <View style={styles.followUps}>
            {followUpChips.map((chip) => (
              <Pressable
                key={chip.id}
                onPress={() => onFollowUpChip(chip)}
                style={({ pressed }) => [styles.followUpChip, pressed && interaction.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.followUpText}>{chip.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  rowUser: {
    justifyContent: 'flex-end',
  },
  rowBot: {
    justifyContent: 'flex-start',
  },
  avatar: {
    marginTop: 2,
  },
  wrap: {
    maxWidth: '86%',
    gap: spacing.xs,
  },
  wrapUser: {
    alignItems: 'flex-end',
  },
  wrapBot: {
    flex: 1,
  },
  bubble: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 3,
  },
  bubbleUser: {
    backgroundColor: colors.surfaceDark,
    borderBottomRightRadius: 4,
  },
  bubbleBot: {
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderTopLeftRadius: 4,
  },
  text: {
    ...typography.body,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  textUser: {
    color: colors.bgPrimary,
  },
  voiceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  voiceTagText: {
    ...typography.micro,
    color: colors.brandLime,
    fontWeight: '700',
  },
  retryBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.tealInk,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 1,
  },
  retryText: {
    ...typography.captionMedium,
    color: colors.tealInk,
    fontWeight: '700',
  },
  followUps: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginTop: 2,
  },
  followUpChip: {
    backgroundColor: naraColors.ivory,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 1,
  },
  followUpText: {
    ...typography.captionMedium,
    color: naraColors.navy,
    fontWeight: '700',
  },
});
