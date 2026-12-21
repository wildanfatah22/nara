import React from 'react';
import { View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { PrimaryButton } from '@/components';
import type { AssistantPayload } from '@/services/api/types';
import { colors } from '@/theme';
import { resolveShortcutTarget } from '../../utils/menuShortcuts';
import { IntentNaraBanner, intentCardStyles as styles } from './intentCardStyles';

/** One "Buka …" button per menu NARA found; ids the app does not know are skipped. */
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
    <View style={styles.intentCard}>
      <IntentNaraBanner payload={payload} />
      {shortcuts.map((item) => (
        <PrimaryButton
          key={item.id}
          label={`Buka ${item.label}`}
          variant="secondary"
          leftIcon={<ArrowRight size={16} color={colors.textPrimary} />}
          onPress={() => onOpenShortcut(item.id)}
        />
      ))}
    </View>
  );
}
