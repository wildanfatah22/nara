import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Mic, RotateCcw } from 'lucide-react-native';
import { NaraMascot } from '@/components';
import type { QuestItem } from '@/services/api/types';
import { colors, interaction, radius, spacing, typography } from '@/theme';
import type { ChatMessageItem } from '../../hooks/useAssistantChat';
import type { AssistantCardActions } from '../../hooks/useAssistantCardActions';
import { getFollowUpChipsForIntent, type NaraFollowUpChip } from '../../utils/naraCompanionHelpers';
import type { AssistantSuggestions } from '../../utils/quickPrompts';
import { mapAssistantPayloadToNara } from '../../utils/naraStateMapper';
import { describeChatMessage } from '../../utils/chatAccessibility';
import { AssistantIntentCards } from '../AssistantIntentCards';

const AVATAR_SIZE = 28;

interface ChatBubbleProps {
  item: ChatMessageItem;
  /** First message of a run from the same sender: shows NARA's face and the bubble's corner. */
  isFirstInGroup: boolean;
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

/** One chat message, grouped like a messaging app: NARA's face only on the first of a run. */
export const ChatBubble = memo(function ChatBubble({
  item,
  isFirstInGroup,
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
      ? (item.followUps ?? getFollowUpChipsForIntent(item.response?.intentType, suggestions))
      : [];
  const canRetry = !isUser && showFollowUps && Boolean(item.retry);

  if (isUser) {
    return (
      <View style={[styles.row, styles.rowUser, isFirstInGroup && styles.groupStart]}>
        <View
          style={[styles.bubble, styles.bubbleUser, isFirstInGroup && styles.cornerUser]}
          accessible
          accessibilityLabel={describeChatMessage(item)}
        >
          {item.isVoice ? (
            <View style={styles.voiceTag}>
              <Mic size={12} color={USER_META_COLOR} />
              <Text style={styles.voiceTagText}>
                Pesan suara
                {item.voiceDurationSec ? `, ${item.voiceDurationSec} detik` : ''}
              </Text>
            </View>
          ) : null}
          <Text style={[styles.text, styles.textUser]}>{item.text}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.row, isFirstInGroup && styles.groupStart]}>
      <View style={styles.avatarSlot} importantForAccessibility="no-hide-descendants">
        {isFirstInGroup ? (
          <NaraMascot
            variant="head"
            mood={
              mapAssistantPayloadToNara(item.response?.payload, {
                intentType: item.response?.intentType,
              }).mood
            }
            size={AVATAR_SIZE}
            backdrop="ivory"
          />
        ) : null}
      </View>

      <View style={styles.botColumn}>
        <View
          style={[styles.bubble, styles.bubbleBot, isFirstInGroup && styles.cornerBot]}
          accessible
          accessibilityLabel={describeChatMessage(item)}
        >
          <Text style={styles.text}>{item.text}</Text>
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
            hitSlop={8}
          >
            <RotateCcw size={14} color={colors.tealInk} />
            <Text style={styles.retryText}>Kirim ulang</Text>
          </Pressable>
        ) : null}

        {followUpChips.length > 0 ? (
          <View style={styles.followUps}>
            {followUpChips.map((chip) => (
              <Pressable
                key={chip.id}
                onPress={() => onFollowUpChip(chip)}
                style={({ pressed }) => [styles.followUpChip, pressed && styles.chipPressed]}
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

const USER_META_COLOR = 'rgba(255, 255, 255, 0.72)';
const BUBBLE_RADIUS = 18;
const BUBBLE_CORNER = 6;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  rowUser: {
    justifyContent: 'flex-end',
    paddingLeft: spacing.xxxl + spacing.lg,
  },
  /** A new speaker gets more air above it than a follow-up line from the same one. */
  groupStart: {
    marginTop: spacing.md,
  },
  avatarSlot: {
    width: AVATAR_SIZE,
  },
  botColumn: {
    flex: 1,
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  bubble: {
    borderRadius: BUBBLE_RADIUS,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
  },
  bubbleUser: {
    backgroundColor: colors.surfaceDark,
  },
  cornerUser: {
    borderTopRightRadius: BUBBLE_CORNER,
  },
  bubbleBot: {
    alignSelf: 'flex-start',
    backgroundColor: colors.tileGray,
  },
  cornerBot: {
    borderTopLeftRadius: BUBBLE_CORNER,
  },
  text: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.textPrimary,
  },
  textUser: {
    color: colors.bgPrimary,
  },
  voiceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  voiceTagText: {
    ...typography.caption,
    color: USER_META_COLOR,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingVertical: spacing.xs,
  },
  retryText: {
    ...typography.bodyBold,
    color: colors.tealInk,
  },
  followUps: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  followUpChip: {
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
  },
  chipPressed: {
    backgroundColor: colors.tileGray,
  },
  followUpText: {
    ...typography.bodyMedium,
    fontSize: 13,
    color: colors.textPrimary,
  },
});
