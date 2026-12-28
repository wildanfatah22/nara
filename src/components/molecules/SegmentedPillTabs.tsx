import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

export interface SegmentOption<T extends string> {
  key: T;
  label: string;
}

interface SegmentedPillTabsProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  activeVariant?: 'white' | 'lime';
  /** Track (background) color behind the tabs. Defaults to `colors.surfaceMuted`. */
  trackColor?: string;
  /** Label color for inactive tabs. Defaults to `colors.textSecondary`. */
  inactiveLabelColor?: string;
}

export function SegmentedPillTabs<T extends string>({
  options,
  value,
  onChange,
  activeVariant = 'white',
  trackColor,
  inactiveLabelColor,
}: SegmentedPillTabsProps<T>) {
  return (
    <View style={[styles.container, trackColor ? { backgroundColor: trackColor } : null]}>
      {options.map((opt) => {
        const isActive = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={[
              styles.tab,
              isActive &&
                (activeVariant === 'lime' ? styles.activeLime : styles.activeWhite),
            ]}
          >
            <Text
              style={[
                styles.label,
                isActive ? styles.activeLabel : styles.inactiveLabel,
                !isActive && inactiveLabelColor ? { color: inactiveLabelColor } : null,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeWhite: {
    backgroundColor: colors.bgPrimary,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  activeLime: {
    backgroundColor: colors.brandLime,
  },
  label: {
    ...typography.bodyBold,
  },
  activeLabel: {
    color: colors.textPrimary,
  },
  inactiveLabel: {
    color: colors.textSecondary,
    fontWeight: '500',
  },
});
