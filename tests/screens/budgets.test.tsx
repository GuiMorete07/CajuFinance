import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { localDate, moneyFromCents } from '@/domain';
import { BudgetFormScreen } from '@/screens/budget-form';
import { BudgetsScreen } from '@/screens/budgets-screen';
import { FinancialProvider, useFinancialCommands } from '@/state/financial-provider';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

const mockRouter = { canGoBack: () => false, back: jest.fn(), push: jest.fn(), replace: jest.fn() };
let mockParams: { id?: string };
const now = () => new Date(2026, 10, 28, 12);
const metadata = { createdAt: '2026-11-28T12:00:00.000Z', updatedAt: '2026-11-28T12:00:00.000Z' };

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
});

async function mount(initial: ReactNode) {
  let disk = JSON.stringify({
    schemaVersion: 1, lastSequence: 2,
    accounts: [{ id: 'account:1', name: 'Conta fictícia', openingBalance: 100000, openingDate: '2026-10-01', ...metadata }],
    cards: [{ id: 'card:2', name: 'Cartão fictício', accountId: 'account:1', ...metadata }],
    transactions: [], budgets: [], goals: [], goalMovements: [],
  });
  let execute!: ReturnType<typeof useFinancialCommands>;
  function Commands() {
    execute = useFinancialCommands();
    return null;
  }
  const storage = {
    read: jest.fn(async () => disk),
    write: jest.fn(async (value: string) => { disk = value; }),
  };
  const tree = (content: ReactNode) => <SafeAreaProvider>
    <FinancialProvider now={now} storage={storage}><Commands />{content}</FinancialProvider>
  </SafeAreaProvider>;
  const view = await render(tree(initial));
  return {
    show: (content: ReactNode) => view.rerender(tree(content)),
    addExpense: async (date: string, amount: number, categoryId: 'cat:food' | 'cat:transport') => {
      let pending!: ReturnType<typeof execute>;
      await act(() => {
        pending = execute({
          type: 'create', kind: 'transaction',
          input: { type: 'expense', amount: moneyFromCents(amount), date: localDate(date), categoryId,
            source: { kind: 'card', id: 'card:2' } },
        });
      });
      const result = await pending;
      expect(result.status).toBe('applied');
    },
    saved: () => JSON.parse(disk),
    reopen: async (content: ReactNode) => { await view.unmount(); await render(tree(content)); },
  };
}

const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const change = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);

async function fill(period: string, limit: string) {
  await screen.findByLabelText('Alimentação');
  await press('Alimentação');
  await change('Mês de referência', period);
  await change('Limite mensal', limit);
}

test('atualiza o consumo em tela por categoria e mês e permite editar e excluir sem apagar despesas', async () => {
  const app = await mount(<BudgetsScreen />);
  expect(await screen.findByText('Nenhum orçamento cadastrado')).toBeOnTheScreen();
  await press('Novo orçamento');
  expect(mockRouter.push).toHaveBeenCalledWith('/orcamentos/novo');
  await app.show(<BudgetFormScreen />);
  expect(screen.queryByLabelText('Salário')).toBeNull();
  await fill('11/2026', '100');
  await press('Salvar');
  await press('Salvar');
  expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  await app.show(<BudgetsScreen />);
  expect(await screen.findByText(/Restante: R\$ 100,00/)).toBeOnTheScreen();

  await app.addExpense('2026-10-31', 3000, 'cat:food');
  await app.addExpense('2026-11-01', 2000, 'cat:transport');
  await app.addExpense('2026-11-01', 12550, 'cat:food');
  expect(await screen.findByText(/Consumido: R\$ 125,50/)).toBeOnTheScreen();
  expect(screen.getByText(/Restante: R\$ 0,00.*125,5%/s)).toBeOnTheScreen();
  expect(screen.getByText(/Limite ultrapassado em R\$ 25,50/)).toBeOnTheScreen();

  await press('Editar Alimentação · 11/2026');
  expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/orcamentos/[id]/editar', params: { id: 'budget:3' } });
  mockParams = { id: 'budget:3' };
  await app.show(<BudgetFormScreen editing />);
  await change('Limite mensal', '200');
  await press('Salvar');
  await app.show(<BudgetsScreen />);
  expect(await screen.findByText(/Restante: R\$ 74,50/)).toBeOnTheScreen();
  expect(screen.queryByText(/Limite ultrapassado/)).toBeNull();

  await press('Excluir Alimentação · 11/2026');
  await press('Cancelar exclusão');
  expect(screen.getByText('Alimentação · 11/2026')).toBeOnTheScreen();
  await press('Excluir Alimentação · 11/2026');
  await press('Confirmar exclusão');
  expect(await screen.findByText('Nenhum orçamento cadastrado')).toBeOnTheScreen();
  await app.reopen(<BudgetsScreen />);
  expect(await screen.findByText('Nenhum orçamento cadastrado')).toBeOnTheScreen();
  expect(app.saved()).toMatchObject({ budgets: [], lastSequence: 6 });
  expect(app.saved().transactions).toHaveLength(3);
});

test('recusa mês inválido, limite zero e orçamento duplicado, preservando os campos', async () => {
  const app = await mount(<BudgetFormScreen />);
  await fill('1120261', '0');
  await press('Salvar');
  expect(screen.getByLabelText('Mês de referência').props.accessibilityHint).toBe('Informe o mês no formato MM/AAAA.');
  expect(screen.getByDisplayValue('1120261')).toBeOnTheScreen();
  await change('Mês de referência', '13/2026');
  await press('Salvar');
  expect(screen.getByLabelText('Mês de referência').props.accessibilityHint).toContain('mês');
  await change('Mês de referência', '11/2026');
  await press('Salvar');
  expect(await screen.findByText('O valor deve ser maior que zero.')).toBeOnTheScreen();
  await change('Limite mensal', '100');
  await press('Salvar');
  await app.show(<BudgetsScreen />);
  await app.show(<BudgetFormScreen />);
  await fill('11/2026', '150');
  await press('Salvar');
  expect(await screen.findByText('Já existe um orçamento para esta categoria neste mês.')).toBeOnTheScreen();
  expect(screen.getByDisplayValue('150')).toBeOnTheScreen();
  expect(app.saved().budgets).toHaveLength(1);
  expect(app.saved().lastSequence).toBe(3);
});
