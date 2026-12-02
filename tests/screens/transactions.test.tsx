import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { deserializeFinancialSnapshot } from '@/persistence/financial-snapshot';
import { AccountsScreen } from '@/screens/account-card-lists';
import { TransactionFormScreen } from '@/screens/transaction-form';
import { TransactionsScreen } from '@/screens/transactions-screen';
import { FinancialProvider } from '@/state/financial-provider';
import { selectTransactionTotal } from '@/state/financial-selectors';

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

async function mount(initial: ReactNode, sameNames = false) {
  let disk = JSON.stringify({
    schemaVersion: 1, lastSequence: sameNames ? 4 : 3,
    accounts: [
      { id: 'account:1', name: 'Principal', openingBalance: 10000, openingDate: '2026-11-01', ...metadata },
      { id: 'account:2', name: sameNames ? 'Principal' : 'Secundária', openingBalance: 0, openingDate: '2026-11-01', ...metadata },
    ],
    cards: [
      { id: 'card:3', name: 'Cartão fictício', accountId: 'account:1', ...metadata },
      ...(sameNames ? [{ id: 'card:4', name: 'Cartão fictício', accountId: 'account:2', ...metadata }] : []),
    ],
    transactions: [], budgets: [], goals: [], goalMovements: [],
  });
  const storage = {
    read: jest.fn(async () => disk),
    write: jest.fn(async (value: string) => { disk = value; }),
  };
  const tree = (content: ReactNode) =>
    <SafeAreaProvider><FinancialProvider now={now} storage={storage}>{content}</FinancialProvider></SafeAreaProvider>;
  const view = await render(tree(initial));
  return {
    show: (content: ReactNode) => view.rerender(tree(content)),
    reopen: async (content: ReactNode) => { await view.unmount(); await render(tree(content)); },
    stateOnDisk: () => deserializeFinancialSnapshot(disk),
    storage,
  };
}

const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const change = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);

async function fill(amount: string, date: string, description: string) {
  await change('Valor', amount);
  await change('Data', date);
  await change('Descrição (opcional)', description);
}

test('distingue vínculos homônimos no lançamento e no filtro', async () => {
  const app = await mount(<TransactionFormScreen />, true);
  await screen.findByLabelText('Conta: Principal · Registro 2');
  await fill('10', '28/11/2026', 'Compra na segunda conta');
  await press('Alimentação');
  await press('Cartão: Cartão fictício · Registro 4');
  await press('Salvar');
  expect(app.stateOnDisk().collections.transactions[0].source).toEqual({ kind: 'card', id: 'card:4' });

  await app.show(<TransactionsScreen />);
  await press('Filtros');
  await press('Principal · Registro 1');
  await press('Aplicar filtros');
  expect(await screen.findByText('Nenhuma transação encontrada')).toBeOnTheScreen();
  await press('Principal · Registro 2');
  await press('Cartão fictício · Registro 4');
  await press('Aplicar filtros');
  expect(await screen.findByText('Compra na segunda conta')).toBeOnTheScreen();
});

test('registra receita e compra uma única vez, edita, confirma exclusão e restaura o saldo', async () => {
  const app = await mount(<TransactionsScreen />);
  expect(await screen.findByText('Nenhuma transação registrada')).toBeOnTheScreen();
  await press('Nova transação');
  expect(mockRouter.push).toHaveBeenCalledWith('/transacoes/nova');
  await app.show(<TransactionFormScreen />);
  await fill('30', '28/11/2026', 'Compra fictícia');
  await press('Alimentação');
  await press('Cartão: Cartão fictício');
  await press('Salvar');
  await press('Salvar');
  expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  await app.show(<AccountsScreen />);
  expect(await screen.findByText('Saldo: R$ 70,00')).toBeOnTheScreen();
  expect(selectTransactionTotal(app.stateOnDisk(), 'expense')).toBe(3000);

  await app.show(<TransactionFormScreen />);
  await press('Receita');
  expect(screen.queryByLabelText('Cartão: Cartão fictício')).toBeNull();
  await fill('50', '28/11/2026', 'Receita fictícia');
  await press('Salário');
  await press('Conta: Principal');
  await press('Salvar');

  await app.show(<TransactionsScreen />);
  await press('Editar Compra fictícia');
  expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/transacoes/[id]/editar', params: { id: 'transaction:4' } });
  mockParams = { id: 'transaction:4' };
  await app.show(<TransactionFormScreen editing />);
  await change('Valor', '20');
  await press('Salvar');
  await app.show(<AccountsScreen />);
  expect(await screen.findByText('Saldo: R$ 130,00')).toBeOnTheScreen();

  await app.show(<TransactionsScreen />);
  await press('Excluir Compra fictícia');
  await press('Cancelar exclusão');
  expect(screen.getByText('Compra fictícia')).toBeOnTheScreen();
  await press('Excluir Compra fictícia');
  await press('Confirmar exclusão');
  expect(screen.queryByText('Compra fictícia')).toBeNull();

  await app.reopen(<AccountsScreen />);
  expect(await screen.findByText('Saldo: R$ 150,00')).toBeOnTheScreen();
  expect(app.stateOnDisk().lastSequence).toBe(5);
});

test('valida o formulário e cruza período inclusivo, tipo, categoria, conta efetiva e cartão', async () => {
  const app = await mount(<TransactionFormScreen />);
  await screen.findByLabelText('Valor');
  await fill('0', '28/11/2026', 'Compra filtrada');
  await press('Alimentação');
  await press('Cartão: Cartão fictício');
  await press('Salvar');
  expect(await screen.findByText('O valor deve ser maior que zero.')).toBeOnTheScreen();
  await change('Valor', '10');
  await change('Data', '281120261');
  await press('Salvar');
  expect(screen.getByLabelText('Data').props.accessibilityHint).toBe('Informe a data no formato DD/MM/AAAA.');
  expect(screen.getByDisplayValue('281120261')).toBeOnTheScreen();
  expect(app.storage.write).not.toHaveBeenCalled();
  await change('Data', '31/10/2026');
  await press('Salvar');
  expect(await screen.findByText('A data da transação deve estar entre a data-base da conta e o dia atual.')).toBeOnTheScreen();
  expect(screen.getByDisplayValue('Compra filtrada')).toBeOnTheScreen();
  expect(app.storage.write).not.toHaveBeenCalled();
  await change('Data', '28/11/2026');
  await press('Salvar');

  await app.show(<TransactionsScreen />);
  await press('Filtros');
  await change('Data inicial', '28/11/2026');
  await change('Data final', '27/11/2026');
  await press('Aplicar filtros');
  expect(await screen.findByText('A data final do filtro deve ser igual ou posterior à inicial.')).toBeOnTheScreen();
  await change('Data final', '28/11/2026');
  await press('Despesa');
  await press('Alimentação');
  await press('Principal');
  await press('Cartão fictício');
  await press('Aplicar filtros');
  expect(screen.getByText('Compra filtrada')).toBeOnTheScreen();
  await press('Secundária');
  await press('Aplicar filtros');
  expect(await screen.findByText('Nenhuma transação encontrada')).toBeOnTheScreen();
  await press('Limpar filtros');
  expect(screen.getByText('Compra filtrada')).toBeOnTheScreen();
});
