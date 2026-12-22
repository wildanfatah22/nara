import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { PrimaryButton } from '@/components';
import type { AssistantPayload } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { MENU_SHORTCUT_REPLY_LIMIT, resolveShortcutTarget } from '../../utils/menuShortcuts';
import { intentCardStyles } from './intentCardStyles';

/**
 * One "Buka …" button per menu NARA found; ids the app does not know are skipped. The full
 * "menu" list is too long for stacked buttons, so it wraps as compact pills instead.
 */
export function MenuShortcutCard({
  payload,
  onOpenShortcut,
}: {
  payload: Extract<AssistantPayload, { kind: 'NAVIGATION' }>;
  onOpenShortcut: (shortcutId: string) => void;
}) {
  const shortcuts = payload.shortcuts.filter((item) => resolveShortcutTarget(item.id));
  if (shortcuts.length === 0) return null;

  return (
    <View style={intentCardStyles.intentCard}>
      {shortcuts.length > MENU_SHORTCUT_REPLY_LIMIT ? (
        <View style={styles.pills}>
          {shortcuts.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onOpenShortcut(item.id)}
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
              accessibilityRole="button"
              accessibilityLabel={`Buka ${item.label}`}
            >
              <Text style={styles.pillText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        shortcuts.map((item) => (
          <PrimaryButton
            key={item.id}
            label={`Buka ${item.label}`}
            variant="secondary"
            leftIcon={<ArrowRight size={16} color={colors.textPrimary} />}
            onPress={() => onOpenShortcut(item.id)}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pill: {
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bgPrimary,
  },
  pillPressed: {
    backgroundColor: colors.tileGray,
  },
  pillText: {
    ...typography.bodyMedium,
    fontSize: 13,
    color: colors.textPrimary,
  },
});
