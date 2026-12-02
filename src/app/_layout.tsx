import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Platform } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { FinancialSession } from '@/auth/financial-session';
import { SessionProvider, useSession } from '@/auth/session';
import { PrimaryButton } from '@/components/ui';
import { AuthPage } from '@/screens/auth-ui';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {
  // O controle do splash nativo é opcional para abrir a sessão.
});

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    primary: colors.primaryAction,
    border: colors.border,
    notification: colors.danger,
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="dark" />
      <SessionProvider><Application /></SessionProvider>
      <AnimatedSplashOverlay />
    </ThemeProvider>
  );
}

function Application() {
  const { user, loading, error, retry } = useSession();
  if (Platform.OS === 'web') {
    return <AuthPage title="Abra no celular"
      description="A conta local do CajuFinance usa o armazenamento seguro de Android e iOS. Abra este projeto no Expo Go." >
      {null}
    </AuthPage>;
  }
  if (loading) return <AuthPage title="Verificando sessão"><ActivityIndicator color={colors.primaryAction} /></AuthPage>;
  if (error) return <AuthPage title="Não foi possível abrir a sessão local">
    <PrimaryButton label="Tentar novamente" onPress={retry} />
  </AuthPage>;

  const navigation = <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Protected guard={!user} redirectTo="/">
      <Stack.Screen name="login" />
      <Stack.Screen name="cadastro" />
    </Stack.Protected>
    <Stack.Protected guard={!!user} redirectTo="/login">
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(complementares)" />
      <Stack.Screen name="perfil" />
    </Stack.Protected>
  </Stack>;
  return user ? <FinancialSession key={user.id} user={user}>{navigation}</FinancialSession> : navigation;
}
