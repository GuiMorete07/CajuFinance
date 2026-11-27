import { Tabs } from 'expo-router';
import { ChartNoAxesCombined, House, List, Target } from 'lucide-react-native';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, minimumTouchTarget, radii, spacing, typography } from '@/theme';

const tabs = [
  { name: 'index', title: 'Início', Icon: House },
  { name: 'transacoes', title: 'Transações', Icon: List },
  { name: 'metas', title: 'Metas', Icon: Target },
  { name: 'relatorios', title: 'Relatórios', Icon: ChartNoAxesCombined },
] as const;

export const unstable_settings = { initialRouteName: 'index' };

export default function TabsLayout() {
  const { fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const labelHeight = typography.caption.lineHeight * fontScale * (fontScale > 1.3 ? 2 : 1);
  const barHeight = Math.max(minimumTouchTarget, Math.ceil(labelHeight) + spacing.xxxl);

  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryAction,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: [styles.bar, { height: barHeight + bottom }],
        tabBarItemStyle: styles.item,
      }}>
      {tabs.map(({ name, title, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarAccessibilityLabel: title,
            tabBarIcon: ({ color, focused }) => (
              <View style={[styles.icon, focused && styles.selectedIcon]}>
                <Icon size={22} color={focused ? colors.onPrimary : color} aria-hidden />
              </View>
            ),
            tabBarLabel: ({ color, focused }) => (
              <Text style={[styles.label, focused && styles.selectedLabel, { color }]}>{title}</Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderTopColor: colors.border },
  item: { minHeight: minimumTouchTarget, minWidth: minimumTouchTarget },
  icon: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIcon: { backgroundColor: colors.primaryAction },
  label: { ...typography.caption, textAlign: 'center' },
  selectedLabel: { fontWeight: typography.button.fontWeight },
});
