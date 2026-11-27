import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { borders, colors, minimumTouchTarget, palette, radii, spacing, typography } from '@/theme';

type ButtonProps = {
  label: string;
  onPress: NonNullable<PressableProps['onPress']>;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export type ButtonAction = Pick<ButtonProps, 'label' | 'onPress'>;

type ButtonVariant = 'primary' | 'secondary' | 'text';

export function PrimaryButton(props: ButtonProps) {
  return <Button {...props} variant="primary" />;
}

export function SecondaryButton(props: ButtonProps) {
  return <Button {...props} variant="secondary" />;
}

export function TextAction(props: ButtonAction) {
  return <Button {...props} variant="text" />;
}

function Button({
  variant,
  label,
  onPress,
  disabled = false,
  loading = false,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps & { variant: ButtonVariant }) {
  const blocked = disabled || loading;
  const foreground = variant === 'primary' ? colors.onPrimary : colors.primaryAction;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={blocked ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && !blocked && pressedStyles[variant],
        disabled && styles.disabled,
      ]}>
      {loading && <ActivityIndicator accessible={false} color={foreground} />}
      <Text style={[typography.button, styles.label, { color: foreground }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minimumTouchTarget,
    minWidth: minimumTouchTarget,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  primary: { backgroundColor: colors.primaryAction, borderWidth: borders.control.borderWidth, borderColor: colors.primaryAction },
  secondary: { ...borders.control, backgroundColor: colors.surface },
  text: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: spacing.xs,
    borderWidth: borders.control.borderWidth,
    borderColor: 'transparent',
  },
  disabled: { opacity: 0.72 },
  label: { flexShrink: 1, textAlign: 'center' },
});

const pressedStyles = StyleSheet.create({
  primary: { backgroundColor: palette.primaryDeep, borderColor: palette.primaryDeep },
  secondary: { backgroundColor: colors.background, borderColor: colors.focusBorder },
  text: { borderColor: colors.focusBorder },
});
