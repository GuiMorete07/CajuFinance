import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { moneyFromCents } from '@/domain';
import { HomeScreen } from '@/screens/home-screen';
import { FinancialProvider, useFinancialCommands } from '@/state/financial-provider';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-router', () => ({ Link: ({ children }: { children: ReactNode }) => children }));
jest.mock('lucide-react-native', () => ({
  CreditCard: () => null, Landmark: () => null, Wallet: () => null, ChevronRight: () => null,
}));

const now = () => new Date(2026, 10, 28, 12);
const metadata = { createdAt: '2026-11-28T12:00:00.000Z', updatedAt: '2026-11-28T12:00:00.000Z' };

test('mostra totais zero, estados vazios e os atalhos existentes', async () => {
  const storage = { read: async () => null, write: jest.fn(async () => {}) };
  await render(<SafeAreaProvider><FinancialProvider now={now} storage={storage}><HomeScreen /></FinancialProvider></SafeAreaProvider>);
  expect(await screen.findByText('Patrimônio líquido')).toBeOnTheScreen();
  expect(screen.getAllByText('R$ 0,00')).toHaveLength(5);
  for (const title of ['Nenhuma conta cadastrada', 'Nenhum orçamento cadastrado', 'Nenhuma meta cadastrada', 'Nenhuma transação registrada']) {
    expect(screen.getByText(title)).toBeOnTheScreen();
  }
  for (const shortcut of ['Contas', 'Cartões', 'Orçamentos']) {
    expect(screen.getByRole('link', { name: shortcut })).toBeOnTheScreen();
  }
  expect(storage.write).not.toHaveBeenCalled();
});

test('exibe carregamento e recupera o dashboard após falha de leitura', async () => {
  let failRead!: (error: Error) => void;
  const storage = {
    read: jest.fn<Promise<string | null>, []>()
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { failRead = reject; }))
      .mockResolvedValue(null),
    write: jest.fn(async () => {}),
  };
  await render(<SafeAreaProvider><FinancialProvider now={now} storage={storage}><HomeScreen /></FinancialProvider></SafeAreaProvider>);
  expect(screen.getByText('Carregando dados financeiros…')).toBeOnTheScreen();
  expect(screen.queryByText('Patrimônio líquido')).toBeNull();
  await act(() => { failRead(new Error('Falha de leitura')); });
  expect(await screen.findByText('Dados financeiros indisponíveis')).toBeOnTheScreen();
  expect(screen.queryByText('Patrimônio líquido')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Tentar restaurar novamente'));
  expect(await screen.findByText('Patrimônio líquido')).toBeOnTheScreen();
});

test('consolida compras, orçamento e reservas e atualiza a tela após um movimento', async () => {
  const snapshot = JSON.stringify({
    schemaVersion: 1, lastSequence: 8,
    accounts: [
      { id: 'account:1', name: 'Principal fictícia', openingBalance: 10000, openingDate: '2026-11-01', ...metadata },
      { id: 'account:2', name: 'Secundária fictícia', openingBalance: 5000, openingDate: '2026-11-01', ...metadata },
    ],
    cards: [{ id: 'card:3', name: 'Cartão fictício', accountId: 'account:1', ...metadata }],
    transactions: [
      { id: 'transaction:4', type: 'income', amount: 4000, date: '2026-11-24', categoryId: 'cat:salary',
        source: { kind: 'account', id: 'account:1' }, description: 'Receita fictícia', ...metadata },
      { id: 'transaction:5', type: 'expense', amount: 3000, date: '2026-11-25', categoryId: 'cat:food',
        source: { kind: 'card', id: 'card:3' }, description: 'Compra fictícia', ...metadata },
    ],
    budgets: [{ id: 'budget:6', categoryId: 'cat:food', period: '2026-11', limit: 2000, ...metadata }],
    goals: [{ id: 'goal:7', name: 'Meta fictícia', targetAmount: 4000, ...metadata }],
    goalMovements: [{ id: 'goal-movement:8', kind: 'contribution', goalId: 'goal:7', accountId: 'account:1',
      amount: 1000, date: '2026-11-28', createdAt: metadata.createdAt }],
  });
  let execute!: ReturnType<typeof useFinancialCommands>;
  function Commands() {
    execute = useFinancialCommands();
    return null;
  }
  const storage = { read: async () => snapshot, write: jest.fn(async (_content: string) => {}) };
  await render(<SafeAreaProvider><FinancialProvider now={now} storage={storage}><Commands /><HomeScreen /></FinancialProvider></SafeAreaProvider>);
  expect(await screen.findByText('R$ 160,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 150,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 10,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 40,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 30,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 30,00 de R$ 20,00 · 150%')).toBeOnTheScreen();
  expect(screen.getByText('Limite ultrapassado em R$ 10,00.')).toBeOnTheScreen();
  expect(screen.getByText('R$ 10,00 de R$ 40,00 · 25%')).toBeOnTheScreen();
  expect(screen.getByText('Compra fictícia')).toBeOnTheScreen();
  expect(screen.getByText('Receita fictícia')).toBeOnTheScreen();

  let pending!: ReturnType<typeof execute>;
  await act(() => {
    pending = execute({ type: 'record-movement', input: {
      kind: 'withdrawal', goalId: 'goal:7', accountId: 'account:1', amount: moneyFromCents(500),
    } });
  });
  expect((await pending).status).toBe('applied');
  expect(await screen.findByText('R$ 155,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 5,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 5,00 de R$ 40,00 · 12,5%')).toBeOnTheScreen();
  expect(screen.getByText('R$ 160,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 40,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 30,00')).toBeOnTheScreen();
});

test('isola estouro do patrimônio e calcula saldo disponível após descontar a reserva exata', async () => {
  const snapshot = JSON.stringify({
    schemaVersion: 1, lastSequence: 4,
    accounts: [
      { id: 'account:1', name: 'Principal fictícia', openingBalance: Number.MAX_SAFE_INTEGER, openingDate: '2026-11-01', ...metadata },
      { id: 'account:2', name: 'Secundária fictícia', openingBalance: 1, openingDate: '2026-11-01', ...metadata },
    ],
    cards: [], transactions: [], budgets: [],
    goals: [{ id: 'goal:3', name: 'Meta fictícia', targetAmount: 2, ...metadata }],
    goalMovements: [{ id: 'goal-movement:4', kind: 'contribution', goalId: 'goal:3', accountId: 'account:1',
      amount: 2, date: '2026-11-28', createdAt: metadata.createdAt }],
  });
  const storage = { read: async () => snapshot, write: jest.fn(async () => {}) };
  await render(<SafeAreaProvider><FinancialProvider now={now} storage={storage}><HomeScreen /></FinancialProvider></SafeAreaProvider>);
  expect(await screen.findByText('Valor fora da faixa monetária')).toBeOnTheScreen();
  expect(screen.getByText('R$ 90.071.992.547.409,90')).toBeOnTheScreen();
  expect(screen.getByText('R$ 0,02')).toBeOnTheScreen();
});
