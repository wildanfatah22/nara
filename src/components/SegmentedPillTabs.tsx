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
}

export function SegmentedPillTabs<T extends string>({
  options,
  value,
  onChange,
  activeVariant = 'white',
}: SegmentedPillTabsProps<T>) {
  return (
    <View style={styles.container}>
      {options.map((opt) => {
        const isActive = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            style={[
              styles.tab,
              isActive &&
                (activeVariant === 'lime' ? styles.activeLime : styles.activeWhite),
            ]}
          >
            <Text style={[styles.label, isActive ? styles.activeLabel : styles.inactiveLabel]}>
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
    shadowColor: '#000',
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
