import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme';

import { TextAction, type ButtonAction } from './buttons';

type SectionHeaderProps = {
  title: string;
  description?: string;
  action?: ButtonAction;
};

export function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
        {title}
      </Text>
      {description ? <Text style={[typography.body, styles.description]}>{description}</Text> : null}
      {action?.onPress && <TextAction {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xxs },
  title: { color: colors.text },
  description: { color: colors.textMuted },
});
