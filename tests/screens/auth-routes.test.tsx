import { fireEvent, renderRouter, screen, testRouter, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import RootLayout from '@/app/_layout';
import { LoginScreen, SignupScreen } from '@/screens/auth-screens';
import { ProfileScreen } from '@/screens/profile-screen';
import { getUserFinancialStorage } from '@/persistence/financial-storage';
import { useFinancialState } from '@/state/financial-provider';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(async () => { throw new Error('Splash nativo indisponível'); }),
}));
jest.mock('@/auth/native-auth', () => {
  const { createLocalAuth } = jest.requireActual<typeof import('@/auth/local-auth')>('@/auth/local-auth');
  const vault = new Map<string, string>();
  let sequence = 0;
  return { localAuth: createLocalAuth({
    read: async (key) => vault.get(key) ?? null,
    write: async (key, value) => { vault.set(key, value); },
    remove: async (key) => { vault.delete(key); },
  }, async (bytes) => Array.from({ length: bytes / 16 }, () => (++sequence).toString(16).padStart(32, '0')).join(''),
  async (password, salt) =>
    (password === 'Senha de teste!' ? 'a' : 'b').repeat(32) + salt) };
});

import { localAuth } from '@/auth/native-auth';

function PrivateHome() {
  const { collections } = useFinancialState();
  return <Text>{collections.accounts[0]?.name ?? 'Início protegido'}</Text>;
}

const routes = {
  _layout: RootLayout,
  '(tabs)/index': PrivateHome,
  '(tabs)/_layout': () => <Stack />,
  '(complementares)/_layout': () => <Stack />,
  '(complementares)/contas/index': PrivateHome,
  login: LoginScreen, cadastro: SignupScreen, perfil: ProfileScreen,
};

test('bloqueia link direto, mantém a sessão e troca de conta sem exibir a base anterior', async () => {
  expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalled();
  await AsyncStorage.clear();
  await localAuth.logout();
  await localAuth.register('Ana Lima', 'ana@example.com', 'Senha de teste!', 'Senha de teste!');
  await localAuth.register('Bia Melo', 'bia@example.com', 'Senha de teste!', 'Senha de teste!');
  const firstId = (await localAuth.login('ana@example.com', 'Senha de teste!')).id;
  await getUserFinancialStorage(firstId).write(JSON.stringify({
    schemaVersion: 1, lastSequence: 1, cards: [], transactions: [], budgets: [], goals: [], goalMovements: [],
    accounts: [{ id: 'account:1', name: 'Dados exclusivos de Ana', openingDate: '2024-01-01',
      openingBalance: 1200, createdAt: '2024-01-01T12:00:00.000Z', updatedAt: '2024-01-01T12:00:00.000Z' }],
  }));
  const authenticated = await renderRouter(routes, { initialUrl: '/' });
  expect(await screen.findByText('Dados exclusivos de Ana')).toBeOnTheScreen();
  await testRouter.push('/perfil');
  expect(await screen.findByText('Ana Lima')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Sair da conta' }));
  await screen.findByRole('button', { name: 'Entrar' });
  expect(screen.queryByText('Dados exclusivos de Ana')).toBeNull();
  await authenticated.unmount();

  const secondSession = await renderRouter(routes, { initialUrl: '/contas' });
  await screen.findByRole('button', { name: 'Entrar' });
  expect(screen.queryByText('Início protegido')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('E-mail'), 'bia@example.com');
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'Senha de teste!');
  await fireEvent.press(screen.getByLabelText('Mostrar: Senha'));
  expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByText('Início protegido')).toBeOnTheScreen();
  expect(screen.queryByText('Dados exclusivos de Ana')).toBeNull();
  await waitFor(() => expect(localAuth.restore()).resolves.toMatchObject({ email: 'bia@example.com' }));
  await secondSession.unmount();
});

test('cadastra pela interface, edita o perfil e exige a senha atual para alterá-la', async () => {
  await AsyncStorage.clear();
  await localAuth.logout();
  const navigation = await renderRouter(routes, { initialUrl: '/cadastro' });
  const fill = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
  const tap = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

  await fireEvent.changeText(await screen.findByLabelText('Nome completo'), 'Rita Silva');
  await fill('E-mail', 'rita@example.com');
  await fill('Senha', 'Senha de teste!');
  await fill('Confirmar senha', 'Senha de teste!');
  await tap('Cadastrar');
  await screen.findByRole('button', { name: 'Entrar' });
  expect(screen.getByText('Conta criada. Entre com seu e-mail e senha.')).toBeOnTheScreen();
  await fill('E-mail', 'rita@example.com');
  await fill('Senha', 'Senha de teste!');
  await tap('Entrar');
  await screen.findByText('Início protegido');
  await testRouter.push('/perfil');
  await fill('Nome completo', 'Rita Melo');
  await fill('E-mail', 'rita.melo@example.com');
  await tap('Salvar dados');
  expect(await screen.findByText('Dados pessoais atualizados.')).toBeOnTheScreen();
  expect(screen.getByText('Rita Melo')).toBeOnTheScreen();

  await fill('Senha atual', 'Senha errada!');
  await fill('Nova senha', 'Senha nova!');
  await fill('Confirmar nova senha', 'Senha nova!');
  await tap('Salvar nova senha');
  expect(await screen.findByText('A senha atual está incorreta.')).toBeOnTheScreen();
  await fill('Senha atual', 'Senha de teste!');
  await tap('Salvar nova senha');
  expect(await screen.findByText('Senha atualizada.')).toBeOnTheScreen();
  await navigation.unmount();
});
