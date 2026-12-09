import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';
import { colors, interaction, spacing, typography } from '@/theme';

const BACK_BUTTON_SIZE = 36;

export interface ScreenHeaderProps {
  title: string;
  /** `center` balances the title between back button and right slot; `start` puts it next to the back button. */
  align?: 'center' | 'start';
  /** Defaults to `navigation.goBack()`. */
  onBack?: () => void;
  /** Optional actions on the right (icon buttons, pills). */
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Standard app bar: back arrow, title and an optional right slot. */
export function ScreenHeader({
  title,
  align = 'center',
  onBack,
  right,
  style,
}: ScreenHeaderProps) {
  const navigation = useNavigation();
  const handleBack = onBack ?? (() => navigation.goBack());
  const centered = align === 'center';

  return (
    <View style={[styles.header, style]}>
      <Pressable
        onPress={handleBack}
        hitSlop={8}
        style={({ pressed }) => [styles.backBtn, pressed && interaction.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Kembali"
      >
        <ArrowLeft size={22} color={colors.textPrimary} />
      </Pressable>

      <Text
        style={[styles.title, centered && styles.titleCentered]}
        numberOfLines={1}
        accessibilityRole="header"
      >
        {title}
      </Text>

      {right ? (
        <View style={styles.right}>{right}</View>
      ) : (
        centered && <View style={styles.backBtn} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: BACK_BUTTON_SIZE,
    height: BACK_BUTTON_SIZE,
    borderRadius: BACK_BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
    flex: 1,
    color: colors.textPrimary,
  },
  titleCentered: {
    textAlign: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
