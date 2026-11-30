import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { type ReactNode } from 'react';
import { Button } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { HomeScreen } from '@/screens/home-screen';
import { ReportsScreen } from '@/screens/reports-screen';
import { entityId, localDate, moneyFromCents } from '@/domain';
import { FinancialProvider, useFinancialCommands } from '@/state/financial-provider';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: ReactNode }) => children,
  useRouter: () => ({ canGoBack: () => false }),
}));
jest.mock('lucide-react-native', () => ({
  CreditCard: () => null, Landmark: () => null, Wallet: () => null, ChevronRight: () => null,
}));
jest.mock('react-native-gifted-charts', () => {
  // Use the same source entry that Metro loads on Android and iOS.
  const charts = jest.requireActual<typeof import('react-native-gifted-charts')>('react-native-gifted-charts/src/index');
  return {
    ...charts,
    BarChart: jest.fn(charts.BarChart), PieChart: jest.fn(charts.PieChart), LineChart: jest.fn(charts.LineChart),
  };
});

import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts';

const now = () => new Date(2026, 10, 28, 12);
const metadata = { createdAt: '2026-11-28T12:00:00.000Z', updatedAt: '2026-11-28T12:00:00.000Z' };
const snapshot = JSON.stringify({
  schemaVersion: 1, lastSequence: 6,
  accounts: [{ id: 'account:1', name: 'Conta fictícia', openingBalance: 20000, openingDate: '2026-10-01', ...metadata }],
  cards: [{ id: 'card:2', name: 'Cartão fictício', accountId: 'account:1', ...metadata }],
  transactions: [
    { id: 'transaction:3', type: 'income', amount: 7000, date: '2026-10-01', categoryId: 'cat:salary',
      source: { kind: 'account', id: 'account:1' }, ...metadata },
    { id: 'transaction:4', type: 'expense', amount: 1000, date: '2026-10-31', categoryId: 'cat:food',
      source: { kind: 'account', id: 'account:1' }, ...metadata },
    { id: 'transaction:5', type: 'expense', amount: 2500, date: '2026-11-01', categoryId: 'cat:food',
      source: { kind: 'card', id: 'card:2' }, ...metadata },
    { id: 'transaction:6', type: 'expense', amount: 1200, date: '2026-11-28', categoryId: 'cat:transport',
      source: { kind: 'account', id: 'account:1' }, ...metadata },
  ],
  budgets: [], goals: [], goalMovements: [],
});

const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const change = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
const measure = (id: string, width: number) => fireEvent(
  screen.getByTestId(id, { includeHiddenElements: true }), 'layout',
  { nativeEvent: { layout: { width, height: 120, x: 0, y: 0 } } },
);

async function measureCharts(width: number) {
  for (const chart of ['comparison', 'categories', 'evolution']) {
    await measure(`report-${chart}-plot`, width);
  }
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

function providers(content: ReactNode, data: string | null = snapshot) {
  return <SafeAreaProvider><FinancialProvider now={now} storage={{ read: async () => data, write: async () => {} }}>
    {content}
  </FinancialProvider></SafeAreaProvider>;
}

test('usa os mesmos totais do dashboard e fornece valores exatos aos gráficos e legendas', async () => {
  await render(providers(<><HomeScreen /><ReportsScreen /></>));
  expect(await screen.findByText('Resultados')).toBeOnTheScreen();
  expect(BarChart).not.toHaveBeenCalled();
  await measureCharts(240);
  expect(screen.getAllByText('R$ 70,00')).toHaveLength(2);
  expect(screen.getAllByText('R$ 47,00')).toHaveLength(2);
  expect(screen.getByText('R$ 35,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 12,00')).toBeOnTheScreen();
  expect(within(screen.getByText('10/2026').parent!).getByText('R$ 60,00')).toBeOnTheScreen();
  expect(within(screen.getByText('11/2026').parent!).getByText('-R$ 37,00')).toBeOnTheScreen();
  expect(jest.mocked(BarChart).mock.lastCall?.[0].data?.map(({ value }) => value)).toEqual([70, 47]);
  expect(jest.mocked(PieChart).mock.lastCall?.[0].data.map(({ value }) => value)).toEqual([3500, 1200]);
  expect(jest.mocked(LineChart).mock.lastCall?.[0].data?.map(({ value }) => value)).toEqual([60, -37]);
});

test('dimensiona os gráficos pela área medida e reage quando o cartão encolhe', async () => {
  await render(providers(<ReportsScreen />));
  await screen.findByText('Resultados');
  await measureCharts(272);
  expect(jest.mocked(BarChart).mock.lastCall?.[0]).toMatchObject({ width: 272, barWidth: 68, yAxisLabelWidth: 0 });
  expect(jest.mocked(LineChart).mock.lastCall?.[0]).toMatchObject({ width: 268, noOfSectionsBelowXAxis: 2 });

  await measureCharts(150);
  expect(jest.mocked(BarChart).mock.lastCall?.[0]).toMatchObject({ width: 150, barWidth: 37.5, spacing: 37.5 });
  expect(jest.mocked(PieChart).mock.lastCall?.[0]).toMatchObject({ radius: 75 });
  expect(jest.mocked(LineChart).mock.lastCall?.[0]).toMatchObject({ width: 146, showScrollIndicator: true });
});

test('aplica datas inclusivas, mantém o período válido após erro e limpa o filtro', async () => {
  await render(providers(<ReportsScreen />));
  await screen.findByText('Resultados');
  await measureCharts(240);
  await change('Data inicial', '01112026');
  await change('Data final', '28112026');
  await press('Aplicar período');
  expect(await screen.findByText('01/11/2026 a 28/11/2026')).toBeOnTheScreen();
  expect(jest.mocked(BarChart).mock.lastCall?.[0].data?.map(({ value }) => value)).toEqual([0, 37]);
  expect(jest.mocked(LineChart).mock.lastCall?.[0].data?.map(({ value }) => value)).toEqual([-37]);
  expect(jest.mocked(LineChart).mock.lastCall?.[0]).toMatchObject({ initialSpacing: 118, dataPointsRadius: 4 });
  await change('Data final', '31/10/2026');
  await press('Aplicar período');
  expect(await screen.findByText('A data final do filtro deve ser igual ou posterior à inicial.')).toBeOnTheScreen();
  expect(screen.getByText('01/11/2026 a 28/11/2026')).toBeOnTheScreen();

  await change('Data inicial', '01/10/2026');
  await change('Data final', '01/10/2026');
  await press('Aplicar período');
  expect(await screen.findByText('Nenhuma despesa neste período.')).toBeOnTheScreen();
  await change('Data inicial', '02/11/2026');
  await change('Data final', '27/11/2026');
  await press('Aplicar período');
  expect(await screen.findByText('Nenhuma transação neste período')).toBeOnTheScreen();
  await press('Limpar período');
  expect(await screen.findByText('Todos os registros')).toBeOnTheScreen();
});

function TransactionControls() {
  const execute = useFinancialCommands();
  const id = entityId('transaction:7', 'transaction');
  const source = { kind: 'account' as const, id: entityId('account:1', 'account') };
  const date = localDate('2026-11-02');
  return <>
    <Button title="Criar lançamento" onPress={() => { void execute({
      type: 'create', kind: 'transaction',
      input: { type: 'expense', amount: moneyFromCents(250), date, categoryId: 'cat:food', source },
    }); }} />
    <Button title="Editar lançamento" onPress={() => { void execute({
      type: 'update', kind: 'transaction', id,
      input: { type: 'income', amount: moneyFromCents(900), date, categoryId: 'cat:salary', source },
    }); }} />
    <Button title="Excluir lançamento" onPress={() => { void execute({ type: 'delete', kind: 'transaction', id }); }} />
  </>;
}

test('atualiza os gráficos após criar, editar e excluir no período aplicado', async () => {
  await render(providers(<><TransactionControls /><ReportsScreen /></>));
  await screen.findByText('Resultados');
  await change('Data inicial', '02112026');
  await change('Data final', '02112026');
  await press('Aplicar período');
  expect(screen.getByText('Nenhuma transação neste período')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Criar lançamento' }));
  await screen.findByText('Alimentação');
  await measureCharts(240);
  expect(jest.mocked(PieChart).mock.lastCall?.[0].data.map(({ value }) => value)).toEqual([250]);

  await fireEvent.press(screen.getByRole('button', { name: 'Editar lançamento' }));
  expect(await screen.findByText('Nenhuma despesa neste período.')).toBeOnTheScreen();
  expect(jest.mocked(BarChart).mock.lastCall?.[0].data?.map(({ value }) => value)).toEqual([9, 0]);
  expect(jest.mocked(LineChart).mock.lastCall?.[0].data?.map(({ value }) => value)).toEqual([9]);

  await fireEvent.press(screen.getByRole('button', { name: 'Excluir lançamento' }));
  expect(await screen.findByText('Nenhuma transação neste período')).toBeOnTheScreen();
  expect(screen.getByText('02/11/2026 a 02/11/2026')).toBeOnTheScreen();
});

test('trata base vazia sem montar gráficos', async () => {
  await render(providers(<ReportsScreen />, null));
  expect(await screen.findByText('Nenhuma transação neste período')).toBeOnTheScreen();
  expect(BarChart).not.toHaveBeenCalled();
  expect(PieChart).not.toHaveBeenCalled();
  expect(LineChart).not.toHaveBeenCalled();
});
