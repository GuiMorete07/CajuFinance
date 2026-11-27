import { Link, type Href } from 'expo-router';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  borders,
  colors,
  layoutSpacing,
  minimumTouchTarget,
  radii,
  shadows,
  spacing,
  typography,
} from '@/theme';

type QuickAccessCardProps = {
  href: Href;
  title: string;
  description: string;
  Icon: LucideIcon;
  iconBackground: string;
  iconColor: string;
};

export function QuickAccessCard({
  href,
  title,
  description,
  Icon,
  iconBackground,
  iconColor,
}: QuickAccessCardProps) {
  // O Slot do Link combina style como objeto. A View interna recebe o estado pressionado.
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={title}
        accessibilityHint={description}>
        {({ pressed }) => (
          <View style={[styles.card, pressed && styles.pressed]}>
            <View style={[styles.icon, { backgroundColor: iconBackground }]}>
              <Icon color={iconColor} size={22} aria-hidden />
            </View>
            <View style={styles.copy}>
              <Text style={[typography.button, styles.title]}>{title}</Text>
              <Text style={[typography.label, styles.description]}>{description}</Text>
            </View>
            <ChevronRight color={colors.primaryAction} size={20} aria-hidden />
          </View>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    ...borders.decorative,
    ...shadows.surface,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: layoutSpacing.cardPadding,
    minHeight: minimumTouchTarget,
    minWidth: minimumTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pressed: { backgroundColor: colors.background, borderColor: colors.focusBorder },
  icon: {
    width: minimumTouchTarget,
    height: minimumTouchTarget,
    borderRadius: radii.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0, gap: spacing.xxs },
  title: { color: colors.text },
  description: { color: colors.textMuted },
});
