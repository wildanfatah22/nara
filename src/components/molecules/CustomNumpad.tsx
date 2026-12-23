import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Delete } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { PrimaryButton } from '../atoms/PrimaryButton';

type KeyValue = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '000' | '0' | 'BACKSPACE';

const ROWS: readonly (readonly KeyValue[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'BACKSPACE'],
] as const;

interface CustomNumpadProps {
  onDigit: (digits: string) => void;
  onBackspace: () => void;
  onDone?: () => void;
  doneLabel?: string;
  showTripleZero?: boolean;
}

/**
 * In-app numeric keypad, as on wondr's Detail Transfer and PIN screens.
 */
export function CustomNumpad({
  onDigit,
  onBackspace,
  onDone,
  doneLabel = 'Selesai',
  showTripleZero = true,
}: CustomNumpadProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.grid}>
        {ROWS.map((row, rIdx) => (
          <View key={rIdx} style={styles.row}>
            {row.map((key) => {
              if (key === '000' && !showTripleZero) {
                return <View key={key} style={styles.keyCell} />;
              }

              return (
                <Pressable
                  key={key}
                  onPress={() => (key === 'BACKSPACE' ? onBackspace() : onDigit(key))}
                  accessibilityRole="button"
                  accessibilityLabel={key === 'BACKSPACE' ? 'Hapus' : key}
                  style={({ pressed }) => [styles.keyCell, pressed && styles.keyPressed]}
                >
                  {key === 'BACKSPACE' ? (
                    <Delete size={22} color={colors.textPrimary} />
                  ) : (
                    <Text style={styles.keyText}>{key}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {onDone ? (
        <View style={styles.doneContainer}>
          <PrimaryButton label={doneLabel} onPress={onDone} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.bgSecondary,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  grid: {
    paddingHorizontal: spacing.sm,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  keyCell: {
    flex: 1,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  keyText: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  doneContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
