import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { borders, colors, layoutSpacing, radii, spacing, typography } from '@/theme';

import { SecondaryButton, type ButtonAction } from './buttons';

type StateProps = {
  title: string;
  visual?: ReactNode;
  action?: ButtonAction;
};

export function EmptyState({ description, ...props }: StateProps & { description: string }) {
  return <StateMessage {...props} message={description} />;
}

export function ErrorState(props: StateProps & { message: string }) {
  return <StateMessage {...props} error />;
}

function StateMessage({
  title,
  message,
  visual,
  action,
  error = false,
}: StateProps & { message: string; error?: boolean }) {
  return (
    <View style={styles.container}>
      {visual != null && (
        <View
          style={styles.visual}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          {visual}
        </View>
      )}
      <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
        {title}
      </Text>
      <Text
        accessibilityRole={error ? 'alert' : undefined}
        accessibilityLiveRegion={error ? 'polite' : undefined}
        style={[typography.body, styles.message]}>
        {message}
      </Text>
      {action?.onPress && <SecondaryButton {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...borders.decorative,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: layoutSpacing.cardPadding,
    gap: spacing.sm,
  },
  visual: { alignSelf: 'flex-start', maxWidth: '100%' },
  title: { color: colors.text },
  message: { color: colors.textMuted },
});
