import { CreditCard, Landmark, Wallet } from 'lucide-react-native';
import { Image, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer, SectionHeader } from '@/components/ui';
import { QuickAccessCard } from '@/components/ui/quick-access-card';
import { borders, colors, layoutSpacing, minimumTouchTarget, palette, radii, shadows, spacing, typography } from '@/theme';

const logoFrameSize = minimumTouchTarget + spacing.xs;
const logoImageSize = logoFrameSize - 2 * (spacing.xxs + borders.decorative.borderWidth);

const destinations = [
  {
    href: '/contas',
    title: 'Contas',
    description: 'Acompanhe suas contas cadastradas.',
    Icon: Landmark,
    background: colors.primaryAction,
    foreground: colors.onPrimary,
  },
  {
    href: '/cartoes',
    title: 'Cartões',
    description: 'Consulte seus cartões e contas vinculadas.',
    Icon: CreditCard,
    background: colors.accentAction,
    foreground: colors.onAccentAction,
  },
  {
    href: '/orcamentos',
    title: 'Orçamentos',
    description: 'Acompanhe seus limites por categoria.',
    Icon: Wallet,
    background: palette.gold,
    foreground: colors.text,
  },
] as const;

export function HomeScreen() {
  return (
    <ScreenContainer scroll safeAreaEdges={['top', 'left', 'right']} contentStyle={styles.content}>
      <View style={styles.brand}>
        <View style={styles.logoSurface}>
          <Image
            aria-hidden
            resizeMode="contain"
            source={require('../assets/brand/logo-cajufinance.jpeg')}
            style={styles.logo}
          />
        </View>
        <Text accessibilityRole="header" style={[typography.screenTitle, styles.title]}>CajuFinance</Text>
      </View>

      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[typography.screenTitle, styles.introTitle]}>
          Organização financeira em um só lugar
        </Text>
      </View>

      <View style={styles.destinations}>
        <SectionHeader title="Contas, cartões e orçamentos" />
        {destinations.map(({ href, title, description, Icon, background, foreground }) => (
          <QuickAccessCard
            key={href}
            href={href}
            title={title}
            description={description}
            Icon={Icon}
            iconBackground={background}
            iconColor={foreground}
          />
        ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: spacing.lg, gap: layoutSpacing.sectionGap },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logoSurface: {
    ...borders.decorative,
    width: logoFrameSize,
    height: logoFrameSize,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.field,
  },
  logo: { width: logoImageSize, height: logoImageSize },
  title: { color: colors.text, flex: 1 },
  intro: {
    ...shadows.surface,
    backgroundColor: colors.balanceSurface,
    borderRadius: radii.featuredCard,
    padding: layoutSpacing.roomyCardPadding,
  },
  introTitle: { color: colors.onPrimary },
  destinations: { gap: spacing.sm },
});
