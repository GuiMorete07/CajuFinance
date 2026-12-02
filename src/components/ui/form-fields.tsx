import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { borders, colors, minimumTouchTarget, radii, spacing, typography } from '@/theme';

type FieldProps = {
  label: string;
  error?: string;
  disabled?: boolean;
};

export function FormTextField({ label, error, disabled, ...input }: FieldProps &
  Pick<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'keyboardType' | 'inputMode'
    | 'secureTextEntry' | 'autoCapitalize' | 'autoComplete' | 'maxLength'>) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        accessibilityHint={error}
        accessibilityState={{ disabled }}
        editable={!disabled}
        placeholderTextColor={colors.textMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.control, typography.body, focused && borders.focused, error && styles.invalid, disabled && styles.disabled]}
      />
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

export function FormOptions<Value extends string>({ label, error, disabled, value, options, onChange }: FieldProps & {
  value: Value | undefined;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
}) {
  const [focused, setFocused] = useState<Value>();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text accessibilityRole="header" style={styles.label}>{label}</Text>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onFocus={() => setFocused(option.value)}
            onBlur={() => setFocused(undefined)}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.control, (pressed || focused === option.value || selected) && borders.focused, disabled && styles.disabled,
            ]}>
            <Text style={styles.label}>{selected ? '● ' : '○ '}{option.label}</Text>
          </Pressable>
        );
      })}
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { ...typography.label, color: colors.text },
  control: {
    ...borders.control,
    minHeight: minimumTouchTarget,
    borderRadius: radii.field,
    backgroundColor: colors.surface,
    color: colors.text,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  invalid: { borderColor: colors.danger },
  disabled: { opacity: 0.65 },
  error: { ...typography.label, color: colors.danger },
});
