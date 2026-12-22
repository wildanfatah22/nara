import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

export interface TextFieldProps extends TextInputProps {
  /** Small label inside the box, above the value. */
  label?: string;
  /** Icon or button on the right edge (eye toggle, contact picker). */
  right?: React.ReactNode;
  /** Grey hint under the box; replaced by `errorText` when there is one. */
  helperText?: string;
  errorText?: string | null;
}

/** Bordered form input used across wondr forms. `style` styles the text itself. */
export function TextField({
  label,
  right,
  helperText,
  errorText,
  style,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const hint = errorText || helperText;

  return (
    <View>
      <View
        style={[styles.box, isFocused && styles.boxFocused, errorText ? styles.boxError : null]}
      >
        <View style={styles.inputCol}>
          {label ? <Text style={styles.label}>{label}</Text> : null}
          <TextInput
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={label}
            {...inputProps}
            onFocus={(e) => {
              setIsFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            style={[styles.input, style]}
          />
        </View>
        {right}
      </View>
      {hint ? <Text style={[styles.hint, errorText ? styles.hintError : null]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  boxFocused: {
    borderColor: colors.textPrimary,
  },
  boxError: {
    borderColor: colors.expenseCoral,
  },
  inputCol: {
    flex: 1,
    justifyContent: 'center',
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.xs,
  },
  hint: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginHorizontal: spacing.md,
  },
  hintError: {
    color: colors.expenseCoral,
  },
});
