import React from 'react';
import { StyleSheet, Switch, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography } from '@/theme';

const DARK_TRACK_OFF = 'rgba(255, 255, 255, 0.24)';
const DARK_SUBTITLE = 'rgba(255, 255, 255, 0.72)';

export interface SettingToggleRowProps {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  /** Leading visual, rendered as given (an icon or an icon tile). */
  icon?: React.ReactNode;
  /** `dark` is for rows placed on dark surfaces such as the Wrapped story. */
  tone?: 'light' | 'dark';
  /** `compact` uses smaller type, for dense cards like the Wrapped share panel. */
  size?: 'regular' | 'compact';
  /** Track color when switched on. */
  activeTrackColor?: string;
  style?: StyleProp<ViewStyle>;
}

/** A labelled on/off setting: optional icon, title, subtitle and a Switch. */
export function SettingToggleRow({
  title,
  subtitle,
  value,
  onValueChange,
  disabled = false,
  icon,
  tone = 'light',
  size = 'regular',
  activeTrackColor = colors.brandTeal,
  style,
}: SettingToggleRowProps) {
  const isDark = tone === 'dark';
  const isCompact = size === 'compact';

  return (
    <View style={[styles.row, isCompact && styles.rowCompact, style]}>
      {icon}
      <View style={styles.textWrap}>
        <Text style={[styles.title, isCompact && styles.titleCompact, isDark && styles.titleDark]}>{title}</Text>
        {subtitle ? (
          <Text
            style={[styles.subtitle, isCompact && styles.subtitleCompact, isDark && styles.subtitleDark]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{
          false: isDark ? DARK_TRACK_OFF : colors.borderLight,
          true: activeTrackColor,
        }}
        thumbColor={colors.bgPrimary}
        accessibilityLabel={title}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowCompact: {
    gap: spacing.sm,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  titleCompact: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  titleDark: {
    color: colors.bgPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  subtitleCompact: {
    ...typography.micro,
    fontWeight: '400',
  },
  subtitleDark: {
    color: DARK_SUBTITLE,
  },
});
