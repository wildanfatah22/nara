import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Mic, X } from 'lucide-react-native';
import { FloatingQRISButton, NaraMascot } from '@/components';
import { prefetchAssistantContext } from '@/features/assistant/hooks/useAssistantChat';
import { useRewardsWallet } from '@/features/assistant/hooks/useRewards';
import {
  resolveDashboardNudge,
  type NaraDockNudgeAction,
} from '@/features/assistant/utils/naraCompanionHelpers';
import { useUiStore } from '@/store/uiStore';
import { colors, naraColors, radius, spacing, typography } from '@/theme';

interface NaraFloatingDockProps {
  bottomOffset: number;
  onPressQris: () => void;
  onOpenChat: (options?: { autoStartVoice?: boolean }) => void;
  onOpenRewards: () => void;
  onTouchActivity: () => void;
}

export function NaraFloatingDock({
  bottomOffset,
  onPressQris,
  onOpenChat,
  onOpenRewards,
  onTouchActivity,
}: NaraFloatingDockProps) {
  const { data: rewardsWallet } = useRewardsWallet();
  const hasDismissedDockNudge = useUiStore((s) => s.hasDismissedDockNudge);
  const dismissDockNudge = useUiStore((s) => s.dismissDockNudge);

  const nudge = useMemo(
    () => resolveDashboardNudge({ wallet: rewardsWallet }),
    [rewardsWallet]
  );

  const handleNudgePress = (action: NaraDockNudgeAction) => {
    onTouchActivity();
    if (action === 'REWARDS') {
      onOpenRewards();
      return;
    }
    if (action === 'VOICE') {
      onOpenChat({ autoStartVoice: true });
      return;
    }
    onOpenChat();
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.anchor, { bottom: bottomOffset }]}
    >
      {!hasDismissedDockNudge ? (
        <View pointerEvents="box-none" style={styles.nudgeRow}>
          <View style={styles.nudgeBubble}>
            <Pressable
              onPress={() => handleNudgePress(nudge.action)}
              style={({ pressed }) => [styles.nudgeTapArea, pressed && styles.pressedOpacity]}
              accessibilityRole="button"
              accessibilityLabel={`Saran NARA: ${nudge.text}`}
            >
              <Text style={styles.nudgeText} numberOfLines={2}>
                {nudge.text}
              </Text>
            </Pressable>
            <Pressable
              onPress={dismissDockNudge}
              hitSlop={8}
              style={styles.nudgeCloseBtn}
              accessibilityLabel="Tutup saran NARA"
            >
              <X size={13} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>
      ) : null}

      <View pointerEvents="box-none" style={styles.buttonsRow}>
        <FloatingQRISButton
          onPress={() => {
            onTouchActivity();
            onPressQris();
          }}
        />

        <Pressable
          onPressIn={() => {
            prefetchAssistantContext();
          }}
          onPress={() => {
            onTouchActivity();
            onOpenChat();
          }}
          onLongPress={() => {
            onTouchActivity();
            onOpenChat({ autoStartVoice: true });
          }}
          delayLongPress={350}
          style={({ pressed }) => [styles.sahabatBtn, pressed && styles.sahabatPressed]}
          accessibilityRole="button"
          accessibilityLabel="Buka Sahabat Wondr bersama NARA"
          accessibilityHint="Ketuk untuk chat, atau tahan untuk langsung perintah suara"
        >
          <View style={styles.avatarRing}>
            <NaraMascot variant="head" size={38} backdrop="ivory" animated />
            {nudge.hasAttentionDot ? <View style={styles.attentionDot} /> : null}
          </View>
          <View style={styles.labelCol}>
            <Text style={styles.sahabatLabel}>NARA</Text>
            <View style={styles.voiceHintRow}>
              <Mic size={10} color={naraColors.navy} />
              <Text style={styles.voiceHintText}>Tahan: Suara</Text>
            </View>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: spacing.xs + 2,
    zIndex: 20,
  },
  nudgeRow: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  nudgeBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: 290,
    backgroundColor: naraColors.navy,
    borderRadius: radius.pill,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: spacing.xs + 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 6,
  },
  nudgeTapArea: {
    flexShrink: 1,
  },
  nudgeText: {
    ...typography.captionMedium,
    color: colors.bgPrimary,
    fontWeight: '600',
  },
  nudgeCloseBtn: {
    padding: 2,
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  sahabatBtn: {
    height: 54,
    paddingLeft: spacing.sm,
    paddingRight: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTeal,
    borderWidth: 1.5,
    borderColor: colors.bgPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  sahabatPressed: {
    transform: [{ scale: 0.96 }],
    backgroundColor: colors.brandTealPressed,
  },
  avatarRing: {
    position: 'relative',
    borderRadius: 21,
    padding: 1,
    backgroundColor: naraColors.orange,
  },
  attentionDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: colors.brandOrange,
    borderWidth: 2,
    borderColor: colors.bgPrimary,
  },
  labelCol: {
    gap: 1,
  },
  sahabatLabel: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  voiceHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  voiceHintText: {
    ...typography.micro,
    color: naraColors.navy,
    fontWeight: '700',
  },
  pressedOpacity: {
    opacity: 0.78,
  },
});
