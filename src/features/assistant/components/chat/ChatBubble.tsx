import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Mic } from 'lucide-react-native';
import { NaraMascot } from '@/components';
import type { QuestItem } from '@/services/api/types';
import { colors, interaction, naraColors, radius, spacing, typography } from '@/theme';
import { formatWIBClock } from '@/utils/formatters';
import type { ChatMessageItem } from '../../hooks/useAssistantChat';
import { VOICE_PLACEHOLDER_TEXT, WELCOME_MESSAGE_ID } from '../../utils/chatMessages';
import type { AssistantCardActions } from '../../hooks/useAssistantCardActions';
import { getFollowUpChipsForIntent, type NaraFollowUpChip } from '../../utils/naraCompanionHelpers';
import type { AssistantSuggestions } from '../../utils/quickPrompts';
import { describeChatMessage } from '../../utils/chatAccessibility';
import { AssistantIntentCards } from '../AssistantIntentCards';

interface ChatBubbleProps {
  item: ChatMessageItem;
  /** First message of a run from the same sender: gets the bubble's corner and more space above. */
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

/** One chat message, grouped like a messaging app: the first of a run gets the bubble's corner. */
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
      ? (item.followUps ??
        getFollowUpChipsForIntent(item.response?.intentType, suggestions, payload))
      : [];
  const canRetry = !isUser && showFollowUps && Boolean(item.retry);

  if (isUser && item.isVoice) {
    // Voice is never stored (stateless STT), so there is nothing to play back: the pill shows
    // that it was spoken and how long, and the transcript sits under it.
    const isTranscribing = item.text === VOICE_PLACEHOLDER_TEXT;
    return (
      <View
        style={[styles.voiceRow, isFirstInGroup && styles.groupStart]}
        accessible
        accessibilityLabel={describeChatMessage(item)}
      >
        <View style={styles.voicePill}>
          <View style={styles.voiceIcon}>
            <Mic size={14} color={colors.textPrimary} />
          </View>
          <View style={styles.wave}>
            {WAVE_BARS.map((height, index) => (
              <View key={index} style={[styles.waveBar, { height }]} />
            ))}
          </View>
          <Text style={styles.voiceDuration}>{formatDuration(item.voiceDurationSec)}</Text>
        </View>
        <Text style={styles.voiceTranscript}>{isTranscribing ? item.text : `"${item.text}"`}</Text>
      </View>
    );
  }

  if (isUser) {
    return (
      <View style={[styles.row, styles.rowUser, isFirstInGroup && styles.groupStart]}>
        <View
          style={[styles.bubble, styles.bubbleUser, isFirstInGroup && styles.cornerUser]}
          accessible
          accessibilityLabel={describeChatMessage(item)}
        >
          <Text style={[styles.text, styles.textUser]}>{item.text}</Text>
        </View>
      </View>
    );
  }

  if (item.id === WELCOME_MESSAGE_ID) {
    return (
      <View
        style={styles.greeting}
        accessible
        accessibilityLabel={`NARA: Halo, aku NARA! ${item.text}`}
      >
        <NaraMascot variant="full" pose="waving" mood="happy" size={72} />
        <View style={styles.greetingText}>
          <Text style={styles.greetingTitle}>Halo, aku NARA!</Text>
          <Text style={styles.greetingBody}>{item.text}</Text>
        </View>
      </View>
    );
  }

  const isError = item.tone === 'error';
  const isSuccess = item.tone === 'success';
  const clock = item.createdAt ? formatWIBClock(new Date(item.createdAt)).replace(' WIB', '') : '';

  return (
    <View style={[styles.row, isFirstInGroup && styles.groupStart]}>
      <View style={styles.botColumn}>
        {isFirstInGroup ? (
          <Text style={styles.meta} importantForAccessibility="no">
            {clock ? `NARA · ${clock}` : 'NARA'}
          </Text>
        ) : null}
        <View
          style={[
            styles.bubble,
            styles.bubbleBot,
            isFirstInGroup && styles.cornerBot,
            isError && styles.bubbleError,
            isSuccess && styles.bubbleSuccess,
          ]}
          accessible
          accessibilityLabel={describeChatMessage(item)}
        >
          {isSuccess ? (
            <View style={styles.successRow}>
              <CheckCircle2 size={18} color={colors.tealInk} />
              <Text style={[styles.text, styles.successText]}>{item.text}</Text>
            </View>
          ) : (
            <Text style={styles.text}>{item.text}</Text>
          )}
          {canRetry ? (
            <Pressable
              onPress={() => onRetry(item.id)}
              style={({ pressed }) => [styles.retryBtn, pressed && interaction.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Coba kirim lagi pesan terakhir"
              hitSlop={8}
            >
              <Text style={styles.retryText}>Coba lagi</Text>
            </Pressable>
          ) : null}
        </View>

        {payload && item.response ? (
          <AssistantIntentCards
            payload={payload}
            intentId={item.response.intentId}
            issuedAt={item.createdAt}
            isDraftDone={item.draftDone}
            liveQuests={liveQuests}
            isActionBusy={isActionBusy}
            {...cardActions}
          />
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

/** Fixed waveform shape for the voice pill (the audio itself is never kept). */
const WAVE_BARS = [8, 14, 20, 12, 18, 10, 16];

function formatDuration(seconds?: number): string {
  if (!seconds || seconds < 0) return '0:00';
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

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
  botColumn: {
    flex: 1,
    gap: spacing.sm,
    // Leaves room on the right so NARA's lines read as hers, opposite the user's.
    paddingRight: spacing.xxxl,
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
  meta: {
    ...typography.micro,
    fontWeight: '700',
    color: colors.tealInk,
  },
  bubbleError: {
    backgroundColor: colors.dangerSurface,
  },
  bubbleSuccess: {
    backgroundColor: colors.tileMint,
    borderWidth: 1,
    borderColor: colors.tealMintLight,
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  successText: {
    flexShrink: 1,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.expenseCoral,
    backgroundColor: colors.bgPrimary,
  },
  retryText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  voiceRow: {
    alignItems: 'flex-end',
    gap: spacing.xs,
    paddingLeft: spacing.xxxl + spacing.lg,
  },
  voicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceDark,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.sm,
    paddingRight: spacing.md,
  },
  voiceIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.naraTileTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  waveBar: {
    width: 3,
    borderRadius: 2,
    backgroundColor: colors.bgPrimary,
  },
  voiceDuration: {
    ...typography.captionMedium,
    color: colors.bgPrimary,
  },
  voiceTranscript: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  greeting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: naraColors.ivory,
  },
  greetingText: {
    flex: 1,
    gap: 2,
  },
  greetingTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  greetingBody: {
    ...typography.caption,
    color: colors.textSecondary,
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
