import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AccountFormScreen, CardFormScreen } from '@/screens/account-card-forms';
import { AccountsScreen, CardsScreen } from '@/screens/account-card-lists';
import { CardInvoicesScreen } from '@/screens/card-invoices-screen';
import { TransactionFormScreen } from '@/screens/transaction-form';
import { FinancialProvider } from '@/state/financial-provider';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

const mockRouter = { canGoBack: jest.fn(), back: jest.fn(), push: jest.fn(), replace: jest.fn() };
let mockParams: { id?: string };
const now = () => new Date(2026, 10, 28, 12);

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canGoBack.mockReturnValue(false);
  mockParams = {};
});

async function mount(initial: ReactNode, clock = now, initialSnapshot: string | null = null) {
  let disk = initialSnapshot;
  const storage = {
    read: jest.fn(async () => disk),
    write: jest.fn(async (value: string) => { disk = value; }),
  };
  function tree(content: ReactNode) {
    return <SafeAreaProvider><FinancialProvider now={clock} storage={storage}>{content}</FinancialProvider></SafeAreaProvider>;
  }
  const view = await render(tree(initial));
  return { ...view, storage, show: (content: ReactNode) => view.rerender(tree(content)) };
}

const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const change = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
async function fillAccount(amount: string, date = '29/02/2024') {
  await screen.findByLabelText('Nome');
  await change('Nome', 'Conta fictícia');
  await change('Saldo inicial', amount);
  await change('Data-base', date);
}

test('cadastra cartão de crédito e paga a fatura com confirmação pela interface', async () => {
  const app = await mount(<AccountFormScreen />);
  await fillAccount('100,00');
  await press('Salvar');
  await app.show(<CardFormScreen />);
  await change('Nome', 'Cartão de crédito fictício');
  await press('Crédito');
  await change('Limite total', '80,00');
  await change('Dia de fechamento', '20');
  await change('Dia de vencimento', '05');
  await press('Conta fictícia');
  await press('Salvar');

  await app.show(<TransactionFormScreen />);
  await change('Valor', '30,00');
  await change('Data', '18112026');
  await press('Alimentação');
  await press('Cartão: Cartão de crédito fictício · Crédito');
  await press('Salvar');
  await app.show(<AccountsScreen />);
  expect(await screen.findByText('Saldo: R$ 100,00')).toBeOnTheScreen();

  await app.show(<CardsScreen />);
  await press('Ver faturas de Cartão de crédito fictício');
  expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/cartoes/[id]/faturas', params: { id: 'card:2' } });
  mockParams = { id: 'card:2' };
  await app.show(<CardInvoicesScreen />);
  expect(await screen.findByText('Fechada')).toBeOnTheScreen();
  expect(screen.getByText('Vencimento: 05/12/2026')).toBeOnTheScreen();
  expect(screen.getByText('Limite disponível: R$ 50,00')).toBeOnTheScreen();
  await press('Simular pagamento da fatura de 20/11/2026');
  await press('Cancelar pagamento');
  expect(screen.queryByText('Paga')).toBeNull();
  await press('Simular pagamento da fatura de 20/11/2026');
  await press('Confirmar pagamento simulado');
  expect(await screen.findByText('Paga')).toBeOnTheScreen();
  expect(screen.getByText('Limite disponível: R$ 80,00')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Simular pagamento da fatura de 20/11/2026')).toBeNull();
  await app.show(<AccountsScreen />);
  expect(await screen.findByText('Saldo: R$ 70,00')).toBeOnTheScreen();
});

test('libera outra fatura quando a selecionada deixa de aceitar pagamento', async () => {
  const metadata = { createdAt: '2026-10-01T12:00:00.000Z', updatedAt: '2026-10-01T12:00:00.000Z' };
  const disk = JSON.stringify({
    schemaVersion: 2, lastSequence: 4, budgets: [], goals: [], goalMovements: [],
    accounts: [{ id: 'account:1', name: 'Conta fictícia', openingBalance: 10000, openingDate: '2026-10-01', ...metadata }],
    cards: [{ id: 'card:2', name: 'Cartão fictício', accountId: 'account:1', type: 'credit',
      creditLimit: 8000, closingDay: 20, dueDay: 5, ...metadata }],
    transactions: ['2026-10-18', '2026-11-18'].map((date, index) => ({
      id: `transaction:${index + 3}`, type: 'expense', amount: 3000, date, categoryId: 'cat:food',
      source: { kind: 'card', id: 'card:2' }, ...metadata,
    })),
  });
  mockParams = { id: 'card:2' };
  let instant = now();
  const app = await mount(<CardInvoicesScreen />, () => instant, disk);
  const october = 'Simular pagamento da fatura de 20/10/2026';
  const november = 'Simular pagamento da fatura de 20/11/2026';
  await press(november);
  expect(screen.getByLabelText(october)).toBeDisabled();

  instant = new Date(2026, 10, 19, 12);
  await app.show(<CardInvoicesScreen />);
  expect(screen.queryByLabelText('Confirmar pagamento simulado')).toBeNull();
  expect(screen.getByLabelText(october)).toBeEnabled();
  await press(october);
  await press('Confirmar pagamento simulado');
  expect(await screen.findByText('Paga')).toBeOnTheScreen();
  expect(JSON.parse(app.storage.write.mock.calls[0][0]).invoicePayments).toMatchObject([{ closingDate: '2026-10-20' }]);
});

test.each([['-10,50', '-R$ 10,50'], ['0', 'R$ 0,00'], ['1234,56', 'R$ 1.234,56']])(
  'cadastra saldo %s, grava e atualiza a lista', async (amount, displayed) => {
    const app = await mount(<AccountsScreen />);
    expect(await screen.findByText('Nenhuma conta cadastrada')).toBeOnTheScreen();
    await press('Nova conta');
    expect(mockRouter.push).toHaveBeenCalledWith('/contas/nova');
    await app.show(<AccountFormScreen />);
    await fillAccount(amount);
    await press('Salvar');
    expect(mockRouter.replace).toHaveBeenCalledWith('/contas');
    await app.show(<AccountsScreen />);
    expect(await screen.findByText(`Saldo: ${displayed}`)).toBeOnTheScreen();
    expect(await screen.findByText('Gravação confirmada.')).toBeOnTheScreen();
  },
);

test('associa rejeições ao campo, mantém o rascunho e permite corrigir', async () => {
  const app = await mount(<AccountFormScreen />);
  await fillAccount('R$ 10', '29/02/2025');
  await press('Salvar');
  expect(await screen.findByText('Informe um valor em reais com até duas casas decimais.')).toBeOnTheScreen();
  await change('Saldo inicial', '10');
  await press('Salvar');
  expect(screen.getByLabelText('Data-base').props.accessibilityHint).toEqual(expect.any(String));
  expect(screen.getByDisplayValue('Conta fictícia')).toBeOnTheScreen();
  expect(app.storage.write).not.toHaveBeenCalled();
  await change('Data-base', '28/02/2025');
  await press('Salvar');
  expect(mockRouter.replace).toHaveBeenCalledWith('/contas');
});

test('valida dias de cartão colados com mais de dois dígitos sem truncá-los', async () => {
  const app = await mount(<AccountFormScreen />);
  await fillAccount('100');
  await press('Salvar');
  await app.show(<CardFormScreen />);
  await change('Nome', 'Cartão fictício');
  await press('Crédito');
  await change('Limite total', '80');
  await press('Conta fictícia');

  for (const [label, invalid, valid] of [
    ['Dia de fechamento', '201', '20'],
    ['Dia de vencimento', '051', '05'],
  ]) {
    expect(screen.getByLabelText(label).props.maxLength).toBeUndefined();
    await change(label, invalid);
    await press('Salvar');
    expect(screen.getByLabelText(label).props.accessibilityHint).toBe('Informe um dia de 1 a 31.');
    expect(screen.getByDisplayValue(invalid)).toBeOnTheScreen();
    expect(app.storage.write).toHaveBeenCalledTimes(1);
    await change(label, valid);
  }

  await press('Salvar');
  expect(app.storage.write).toHaveBeenCalledTimes(2);
  expect(JSON.parse(app.storage.write.mock.calls[1][0]).cards).toMatchObject([{ closingDay: 20, dueDay: 5 }]);
});

test('edita os dois registros, exige confirmação e respeita o bloqueio por vínculo', async () => {
  const app = await mount(<CardsScreen />);
  expect(await screen.findByText('Nenhuma conta disponível')).toBeOnTheScreen();
  await press('Cadastrar conta');
  expect(mockRouter.push).toHaveBeenCalledWith('/contas/nova');
  await app.show(<AccountFormScreen />);
  await fillAccount('100');
  mockRouter.canGoBack.mockReturnValue(true);
  await press('Salvar');
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  mockParams = { id: 'account:1' };
  await app.show(<AccountFormScreen editing />);
  expect(screen.getByDisplayValue('29/02/2024')).toBeOnTheScreen();
  await change('Nome', 'Conta editada');
  await press('Salvar');
  await app.show(<CardFormScreen />);
  await change('Nome', 'Cartão fictício');
  await press('Salvar');
  expect(await screen.findByText('Selecione a conta vinculada.')).toBeOnTheScreen();
  expect(screen.getByLabelText('Conta vinculada').props.accessibilityRole).toBe('radiogroup');
  expect(screen.getByRole('radio', { name: 'Conta editada' })).toBeEnabled();
  await press('Conta editada');
  await press('Salvar');
  await app.show(<CardsScreen />);
  expect(await screen.findByText('Conta vinculada: Conta editada')).toBeOnTheScreen();
  await press('Editar Cartão fictício');
  expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/cartoes/[id]/editar', params: { id: 'card:2' } });
  mockParams = { id: 'card:2' };
  await app.show(<CardFormScreen editing />);
  await change('Nome', 'Cartão editado');
  await press('Salvar');
  await app.show(<AccountsScreen />);
  await press('Excluir Conta editada');
  expect(screen.getByText('Excluir “Conta editada” definitivamente?')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Confirmar exclusão' }).props.accessibilityHint).toBe('Excluir Conta editada');
  await press('Cancelar exclusão');
  expect(screen.queryByLabelText('Confirmar exclusão')).toBeNull();
  await press('Excluir Conta editada');
  await press('Confirmar exclusão');
  expect(await screen.findByText('A conta possui registros vinculados.')).toBeOnTheScreen();
  await app.show(<CardsScreen />);
  await press('Excluir Cartão editado');
  await press('Confirmar exclusão');
  expect(await screen.findByText('Nenhum cartão cadastrado')).toBeOnTheScreen();
  await app.show(<AccountsScreen />);
  await press('Excluir Conta editada');
  await press('Confirmar exclusão');
  expect(await screen.findByText('Nenhuma conta cadastrada')).toBeOnTheScreen();
});

test('oferece retorno à lista para edição com ID inválido ou ausente', async () => {
  mockParams = { id: 'card:1' };
  const app = await mount(<AccountFormScreen editing />);
  expect(await screen.findByText('Conta não encontrada')).toBeOnTheScreen();
  await press('Voltar à listagem');
  expect(mockRouter.replace).toHaveBeenCalledWith('/contas');
  mockParams = {};
  await app.show(<CardFormScreen editing />);
  expect(await screen.findByText('Cartão não encontrado')).toBeOnTheScreen();
});

test('bloqueia dados durante a restauração e recupera a leitura mediante nova tentativa', async () => {
  const app = await mount(<AccountsScreen />);
  expect(await screen.findByText('Nenhuma conta cadastrada')).toBeOnTheScreen();
  await app.unmount();
  app.storage.read.mockRejectedValueOnce(new Error('Falha de leitura'));
  await render(<SafeAreaProvider><FinancialProvider now={now} storage={app.storage}><AccountsScreen /></FinancialProvider></SafeAreaProvider>);
  expect(await screen.findByText('Dados financeiros indisponíveis')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Nova conta')).toBeNull();
  await press('Tentar restaurar novamente');
  expect(await screen.findByText('Nenhuma conta cadastrada')).toBeOnTheScreen();
});

test('deduplica submissões e tenta gravar a mesma revisão após falha', async () => {
  const app = await mount(<AccountFormScreen />);
  await fillAccount('10');
  let fail!: (error: Error) => void;
  app.storage.write.mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject; }));
  await press('Salvar');
  await press('Salvar');
  await app.show(<AccountsScreen />);
  expect(await screen.findByText('Gravação pendente…')).toBeOnTheScreen();
  expect(app.storage.write).toHaveBeenCalledTimes(1);
  await act(() => { fail(new Error('Falha de gravação')); });
  expect(await screen.findByText('Falha na gravação')).toBeOnTheScreen();
  await press('Tentar gravar novamente');
  expect(await screen.findByText('Gravação confirmada.')).toBeOnTheScreen();
  expect(app.storage.write).toHaveBeenCalledTimes(2);
  expect(app.storage.write.mock.calls[1][0]).toBe(app.storage.write.mock.calls[0][0]);
  expect(screen.getAllByText('Conta fictícia')).toHaveLength(1);
});
