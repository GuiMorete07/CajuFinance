import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { localDate } from '@/domain';
import { deserializeFinancialSnapshot } from '@/persistence/financial-snapshot';
import { GoalFormScreen } from '@/screens/goal-form';
import { GoalMovementsScreen } from '@/screens/goal-movements';
import { GoalsScreen } from '@/screens/goals-screen';
import { FinancialProvider } from '@/state/financial-provider';
import {
  selectAccountBalance, selectAvailableBalance, selectNetWorth, selectTransactionTotal,
} from '@/state/financial-selectors';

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
    schemaVersion: 1, lastSequence: 1,
    accounts: [{ id: 'account:1', name: 'Conta fictícia', openingBalance: 10000, openingDate: '2026-11-01', ...metadata }],
    cards: [], transactions: [], budgets: [], goals: [], goalMovements: [],
  });
  const storage = {
    read: async () => disk,
    write: async (value: string) => { disk = value; },
  };
  const tree = (content: ReactNode) => <SafeAreaProvider>
    <FinancialProvider now={now} storage={storage}>{content}</FinancialProvider>
  </SafeAreaProvider>;
  let view = await render(tree(initial));
  return {
    show: (content: ReactNode) => view.rerender(tree(content)),
    saved: () => deserializeFinancialSnapshot(disk, localDate('2026-11-28')),
    reopen: async (content: ReactNode) => {
      await view.unmount();
      view = await render(tree(content));
    },
  };
}

const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const change = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);

async function fillGoal(target: string) {
  await screen.findByLabelText('Nome');
  await change('Nome', 'Meta fictícia');
  await change('Valor-alvo', target);
}

test('valida cadastro, edita prazo e exclui meta sem histórico após confirmação', async () => {
  const app = await mount(<GoalsScreen />);
  expect(await screen.findByText('Nenhuma meta cadastrada')).toBeOnTheScreen();
  await press('Nova meta');
  expect(mockRouter.push).toHaveBeenCalledWith('/metas/nova');
  await app.show(<GoalFormScreen />);
  await fillGoal('0');
  await press('Salvar');
  expect(await screen.findByText('O valor deve ser maior que zero.')).toBeOnTheScreen();
  await change('Valor-alvo', '50');
  await change('Prazo (opcional)', '31/02/2027');
  await press('Salvar');
  expect(screen.getByLabelText('Prazo (opcional)').props.accessibilityHint).toEqual(expect.any(String));
  expect(screen.getByDisplayValue('Meta fictícia')).toBeOnTheScreen();
  await change('Prazo (opcional)', '28/02/2027');
  await press('Salvar');
  await press('Salvar');
  expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  await app.show(<GoalsScreen />);
  expect(await screen.findByText(/Prazo: 28\/02\/2027/)).toBeOnTheScreen();

  await press('Editar Meta fictícia');
  expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/metas/[id]/editar', params: { id: 'goal:2' } });
  mockParams = { id: 'goal:2' };
  await app.show(<GoalFormScreen editing />);
  await change('Prazo (opcional)', '');
  await change('Valor-alvo', '60');
  await press('Salvar');
  await app.show(<GoalsScreen />);
  expect(await screen.findByText(/Valor-alvo: R\$ 60,00/)).toBeOnTheScreen();
  expect(screen.queryByText(/Prazo:/)).toBeNull();
  await press('Excluir Meta fictícia');
  await press('Cancelar exclusão');
  expect(screen.getByText('Meta fictícia')).toBeOnTheScreen();
  await press('Excluir Meta fictícia');
  await press('Confirmar exclusão');
  expect(await screen.findByText('Nenhuma meta cadastrada')).toBeOnTheScreen();
  expect(app.saved().lastSequence).toBe(2);
});

test('bloqueia reserva ativa e persiste a exclusão definitiva após resgate integral', async () => {
  const app = await mount(<GoalFormScreen />);
  await fillGoal('50');
  await press('Salvar');
  await app.show(<GoalsScreen />);
  await press('Movimentos de Meta fictícia');
  expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/metas/[id]/movimentos', params: { id: 'goal:2' } });
  mockParams = { id: 'goal:2' };
  await app.show(<GoalMovementsScreen />);
  expect(await screen.findByText('Nenhum movimento registrado')).toBeOnTheScreen();
  await press('Contribuir');
  await press('Conta fictícia');
  await change('Valor', '101');
  await press('Registrar movimento');
  expect(await screen.findByText('O saldo da conta não cobre suas reservas ativas.')).toBeOnTheScreen();
  await change('Valor', '50');
  await press('Registrar movimento');
  expect(await screen.findByText('Contribuição · R$ 50,00')).toBeOnTheScreen();
  await app.show(<GoalsScreen />);
  expect(await screen.findByText(/100%.*Meta atingida/s)).toBeOnTheScreen();
  expect(selectAvailableBalance(app.saved(), 'account:1')).toBe(5000);
  await press('Excluir Meta fictícia');
  expect(screen.getByText('Excluir definitivamente esta meta e seu histórico de aportes e resgates?')).toBeOnTheScreen();
  await press('Confirmar exclusão');
  expect(await screen.findByText(/Resgate todo o valor reservado em cada conta/i)).toBeOnTheScreen();

  await app.show(<GoalMovementsScreen />);
  await press('Retirar');
  await press('Conta fictícia');
  await change('Valor', '51');
  await press('Registrar movimento');
  expect(await screen.findByText('A reserva da conta para a meta não pode ser negativa.')).toBeOnTheScreen();
  await change('Valor', '50');
  await press('Registrar movimento');
  expect(await screen.findByText('Retirada · R$ 50,00')).toBeOnTheScreen();
  await app.show(<GoalsScreen />);
  expect(await screen.findByText(/Acumulado: R\$ 0,00 · 0%/)).toBeOnTheScreen();
  expect(screen.queryByText(/Meta atingida/)).toBeNull();
  await app.reopen(<GoalMovementsScreen />);
  expect(await screen.findByText('Contribuição · R$ 50,00')).toBeOnTheScreen();
  expect(screen.getByText('Retirada · R$ 50,00')).toBeOnTheScreen();

  await app.show(<GoalsScreen />);
  await press('Excluir Meta fictícia');
  await press('Confirmar exclusão');
  expect(await screen.findByText('Nenhuma meta cadastrada')).toBeOnTheScreen();
  await app.reopen(<GoalsScreen />);
  expect(await screen.findByText('Nenhuma meta cadastrada')).toBeOnTheScreen();
  const state = app.saved();
  expect(state.collections.goals).toEqual([]);
  expect(state.collections.goalMovements).toEqual([]);
  expect(state.lastSequence).toBe(4);
  expect(selectAvailableBalance(state, 'account:1')).toBe(10000);
  expect(selectAccountBalance(state, 'account:1')).toBe(10000);
  expect(selectNetWorth(state)).toBe(10000);
  expect(selectTransactionTotal(state, 'income')).toBe(0);
  expect(selectTransactionTotal(state, 'expense')).toBe(0);
});
