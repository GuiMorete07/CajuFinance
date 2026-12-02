import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { StrictMode, Suspense, use, useEffect, useLayoutEffect, type PropsWithChildren } from 'react';
import { Text } from 'react-native';

import { creditInvoices, localDate, moneyFromCents } from '@/domain';
import { FINANCIAL_STORAGE_KEY, getUserFinancialStorage, type FinancialStorage } from '@/persistence/financial-storage';
import {
  FinancialProvider, useFinancialCommands, useFinancialRestoration, useFinancialState,
  type FinancialCommandResult,
} from '@/state/financial-provider';
import { initialFinancialState } from '@/state/financial-state';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const now = () => new Date(2026, 10, 28, 12);
const meta = { createdAt: '2026-11-27T12:00:00.000Z', updatedAt: '2026-11-27T12:00:00.000Z' };
const snapshot = {
  schemaVersion: 1,
  lastSequence: 10,
  accounts: [{ id: 'account:1', name: 'Mantida', openingBalance: 500, openingDate: '2026-11-27', ...meta }],
  cards: [],
  transactions: [],
  budgets: [],
  goals: [{ id: 'goal:3', name: 'Viagem', targetAmount: 200, ...meta }],
  goalMovements: [{
    id: 'goal-movement:4', kind: 'contribution', accountId: 'account:1', goalId: 'goal:3',
    date: '2026-11-27', amount: 100, createdAt: meta.createdAt,
  }],
};
const raw = JSON.stringify(snapshot);
const creditSnapshot = {
  ...snapshot,
  schemaVersion: 2,
  cards: [{ id: 'card:2', name: 'Crédito', type: 'credit', accountId: 'account:1',
    creditLimit: 500, closingDay: 28, dueDay: 5, ...meta }],
  transactions: [
    { id: 'transaction:5', type: 'expense', amount: 80, date: '2026-11-28', categoryId: 'cat:food',
      source: { kind: 'card', id: 'card:2' }, ...meta },
    { id: 'transaction:7', type: 'expense', amount: 20, date: '2026-11-29', categoryId: 'cat:food',
      source: { kind: 'card', id: 'card:2' }, ...meta },
  ],
  goalMovements: [{ ...snapshot.goalMovements[0], date: '2026-11-28' }],
  invoicePayments: [{ id: 'invoice-payment:6', cardId: 'card:2', accountId: 'account:1',
    closingDate: '2026-11-28', date: '2026-11-29', amount: 80, createdAt: '2026-11-29T12:00:00.000Z' }],
};
const command = {
  type: 'create', kind: 'account',
  input: { name: 'Nova', openingBalance: moneyFromCents(0), openingDate: localDate('2026-11-28') },
} as const;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((fulfill) => { resolve = fulfill; });
  return { promise, resolve };
}

function readHooks() {
  return { ...useFinancialRestoration(), state: useFinancialState(), execute: useFinancialCommands() };
}

function mount(storage: FinancialStorage, clock = now) {
  const wrapper = ({ children }: PropsWithChildren) => (
    <FinancialProvider storage={storage} now={clock}>{children}</FinancialProvider>
  );
  return renderHook(readHooks, { wrapper });
}

async function create(execute: ReturnType<typeof useFinancialCommands>) {
  const pending: Promise<FinancialCommandResult>[] = [];
  await act(() => { pending.push(execute(command)); });
  return pending[0];
}

test('bloqueia durante a leitura e publica o snapshot completo antes da próxima alocação', async () => {
  const reading = deferred<string | null>();
  const read = jest.fn(() => reading.promise);
  const write = jest.fn(async () => {});
  const clock = jest.fn(now);
  const { result } = await mount({ read, write }, clock);

  expect(result.current.availability).toEqual({ status: 'restoring' });
  expect(result.current.retry()).toBe(false);
  await expect(result.current.execute(command)).resolves.toEqual({ status: 'unavailable', reason: 'restoring' });
  expect(clock).not.toHaveBeenCalled();
  expect(result.current.state).toBe(initialFinancialState);
  expect(write).not.toHaveBeenCalled();

  await act(() => { reading.resolve(raw); });
  expect(result.current.availability).toEqual({ status: 'ready' });
  const { state } = result.current;
  expect(state.lastSequence).toBe(10);
  expect(state.collections.accounts).toEqual(snapshot.accounts);
  expect(state.collections.goals).toEqual(snapshot.goals);
  expect(state.collections.goalMovements).toEqual(snapshot.goalMovements);
  expect(Object.isFrozen(state.collections.goalMovements[0])).toBe(true);
  expect(result.current.retry()).toBe(false);
  expect(write).not.toHaveBeenCalled();
  expect(await create(result.current.execute)).toMatchObject({ status: 'applied', state: { lastSequence: 11 } });
  expect(result.current.state.collections.accounts.map(({ id }) => id)).toEqual(['account:1', 'account:11']);
  expect(read).toHaveBeenCalledTimes(1);
  expect(write).toHaveBeenCalledTimes(1);
});

test('habilita estado vazio somente quando a chave está ausente', async () => {
  const write = jest.fn(async () => {});
  const { result } = await mount({ read: async () => null, write });
  expect(result.current.availability.status).toBe('ready');
  expect(result.current.state).toBe(initialFinancialState);
  expect(write).not.toHaveBeenCalled();
  expect(await create(result.current.execute)).toMatchObject({ status: 'applied', state: { lastSequence: 1 } });
  expect(result.current.retry()).toBe(false);
  expect(write).toHaveBeenCalledTimes(1);
});

test('usa o adaptador AsyncStorage no provedor montado sem injeção', async () => {
  await AsyncStorage.setItem(FINANCIAL_STORAGE_KEY, raw);
  jest.clearAllMocks();
  try {
    const wrapper = ({ children }: PropsWithChildren) => <FinancialProvider now={now}>{children}</FinancialProvider>;
    const { result } = await renderHook(readHooks, { wrapper });
    expect(AsyncStorage.multiGet).toHaveBeenCalledWith([FINANCIAL_STORAGE_KEY]);
    expect(result.current.availability.status).toBe('ready');
    expect(result.current.state.lastSequence).toBe(10);
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  } finally {
    await AsyncStorage.clear();
  }
});

test.each([
  ['', { kind: 'snapshot', code: 'INVALID_JSON', field: 'snapshot' }],
  ['[]', { kind: 'snapshot', code: 'INVALID_ENVELOPE', field: 'snapshot' }],
  ['{}', { kind: 'snapshot', code: 'INVALID_VERSION', field: 'schemaVersion' }],
  ['{"schemaVersion":3}', { kind: 'snapshot', code: 'UNSUPPORTED_VERSION', field: 'schemaVersion' }],
  [JSON.stringify({ ...snapshot, lastSequence: 0 }), { kind: 'snapshot', code: 'INVALID_SEQUENCE', field: 'lastSequence' }],
  [JSON.stringify({ ...snapshot, accounts: [] }), { kind: 'domain', code: 'MISSING_REFERENCE', field: 'accountId' }],
  [JSON.stringify({ ...creditSnapshot, invoicePayments: [{ ...creditSnapshot.invoicePayments[0], amount: 81 }] }),
    { kind: 'domain', code: 'PAID_INVOICE_IMMUTABLE', field: 'closingDate' }],
  [JSON.stringify({ ...creditSnapshot, invoicePayments: [{ ...creditSnapshot.invoicePayments[0], date: '2026-11-28' }] }),
    { kind: 'domain', code: 'INVALID_INVOICE_PAYMENT', field: 'closingDate' }],
  [JSON.stringify({ ...creditSnapshot,
    transactions: [{ ...creditSnapshot.transactions[0], date: '9999-12-28' }], invoicePayments: [] }),
    { kind: 'domain', code: 'INVALID_DATA', field: 'date' }],
] as const)('mantém a base indisponível e o armazenamento intacto com erro %j', async (content, error) => {
  const write = jest.fn(async () => {});
  const { result } = await mount({ read: async () => content, write });
  expect(result.current.availability).toEqual({ status: 'failed', error });
  expect(result.current.state).toBe(initialFinancialState);
  await expect(result.current.execute(command)).resolves.toEqual({ status: 'unavailable', reason: 'restore-failed' });
  expect(write).not.toHaveBeenCalled();
});

test('distingue erro de leitura e permite uma única nova tentativa, mesmo com chamadas consecutivas', async () => {
  const retryRead = deferred<string | null>();
  const read = jest.fn(() => retryRead.promise).mockRejectedValueOnce(new Error('conteúdo privado'));
  const write = jest.fn(async () => {});
  const { result } = await mount({ read, write });
  expect(result.current.availability).toEqual({ status: 'failed', error: { kind: 'storage', code: 'READ_FAILED' } });
  await act(() => {
    expect(result.current.retry()).toBe(true);
    expect(result.current.retry()).toBe(false);
  });
  expect(result.current.availability.status).toBe('restoring');
  await expect(result.current.execute(command)).resolves.toEqual({ status: 'unavailable', reason: 'restoring' });
  expect(read).toHaveBeenCalledTimes(2);
  await act(() => { retryRead.resolve(raw); });
  expect(result.current.availability.status).toBe('ready');
  expect(result.current.state.lastSequence).toBe(10);
  expect(result.current.retry()).toBe(false);
  expect(write).not.toHaveBeenCalled();
});

test.each([
  ['na data normal', () => new Date(2026, 11, 30, 12)],
  ['com o relógio retrocedido', () => new Date(2026, 10, 27, 15)],
])('restaura transações, movimentos e faturas sem regravar %s', async (_, instant) => {
  const clock = jest.fn(instant);
  const write = jest.fn(async () => {});
  const { result } = await mount({ read: async () => JSON.stringify(creditSnapshot), write }, clock);
  expect(clock).not.toHaveBeenCalled();
  expect(result.current.availability).toEqual({ status: 'ready' });
  const { collections, lastSequence } = result.current.state;
  expect(lastSequence).toBe(creditSnapshot.lastSequence);
  expect(collections).toMatchObject({
    transactions: creditSnapshot.transactions, goalMovements: creditSnapshot.goalMovements,
    invoicePayments: creditSnapshot.invoicePayments,
  });
  const [card] = collections.cards;
  if (card.type !== 'credit') throw new Error('Cartão de crédito não restaurado.');
  expect(creditInvoices(card, collections, localDate('2026-11-27'))).toMatchObject([
    { closingDate: '2026-12-28', status: 'open', amount: 20 },
    { closingDate: '2026-11-28', status: 'paid', amount: 80 },
  ]);
  expect(write).not.toHaveBeenCalled();
});

test('restaura sem consultar o relógio inválido e rejeita somente o novo comando', async () => {
  const write = jest.fn(async () => {});
  const { result } = await mount({ read: async () => raw, write }, () => new Date(NaN));
  expect(result.current.availability).toEqual({ status: 'ready' });
  expect(result.current.state.lastSequence).toBe(10);
  expect(await create(result.current.execute)).toMatchObject({ status: 'failed', reason: 'unexpected' });
  expect(result.current.state.lastSequence).toBe(10);
  expect(write).not.toHaveBeenCalled();
});

test('mantém os limites de datas para comandos com histórico restaurado após retrocesso', async () => {
  const write = jest.fn(async () => {});
  const { result } = await mount({ read: async () => JSON.stringify(creditSnapshot), write },
    () => new Date(2026, 10, 27, 23));
  const before = result.current.state;
  const purchase = {
    type: 'expense', amount: moneyFromCents(80), date: localDate('2026-11-28'), categoryId: 'cat:food',
    source: { kind: 'card', id: 'card:2' },
  } as const;
  await expect(result.current.execute({
    type: 'create', kind: 'transaction', input: { ...purchase, date: localDate('2026-11-29') },
  }))
    .resolves.toMatchObject({ status: 'rejected', error: { code: 'TRANSACTION_DATE_OUT_OF_RANGE' } });
  await expect(result.current.execute({
    type: 'update', kind: 'transaction', id: 'transaction:5', input: { ...purchase, description: 'Alterada' },
  })).resolves.toMatchObject({ status: 'rejected', error: { code: 'TRANSACTION_DATE_OUT_OF_RANGE' } });
  await expect(result.current.execute({ type: 'pay-invoice', cardId: 'card:2', closingDate: localDate('2026-11-28') }))
    .resolves.toMatchObject({ status: 'rejected', error: { code: 'INVOICE_ALREADY_PAID' } });
  await expect(result.current.execute({ type: 'pay-invoice', cardId: 'card:2', closingDate: localDate('2026-12-28') }))
    .resolves.toMatchObject({ status: 'rejected', error: { code: 'INVOICE_NOT_CLOSED' } });
  expect(result.current.state).toBe(before);
  expect(write).not.toHaveBeenCalled();

  expect(await create(result.current.execute)).toMatchObject({ status: 'applied', state: { lastSequence: 11 } });
  expect(result.current.state.collections.transactions).toEqual(before.collections.transactions);
  expect(result.current.state.collections.goalMovements).toEqual(before.collections.goalMovements);
  expect(result.current.state.collections.invoicePayments).toEqual(before.collections.invoicePayments);

  let movement!: Promise<FinancialCommandResult>;
  await act(() => {
    movement = result.current.execute({ type: 'record-movement',
      input: { goalId: 'goal:3', accountId: 'account:1', kind: 'contribution', amount: moneyFromCents(10) } });
  });
  await expect(movement).resolves.toMatchObject({ status: 'applied' });
  expect(result.current.state.collections.goalMovements.at(-1)).toMatchObject({ date: '2026-11-27', amount: 10 });
});

test('restaura apenas os registros da chave do perfil ativo com o relógio retrocedido', async () => {
  const first = getUserFinancialStorage('etapa04-perfil-a');
  const second = getUserFinancialStorage('etapa04-perfil-b');
  const secondRaw = JSON.stringify({ ...snapshot, accounts: [{ ...snapshot.accounts[0], name: 'Outro perfil' }] });
  const firstRaw = JSON.stringify(creditSnapshot);
  await first.write(firstRaw);
  await second.write(secondRaw);
  const earlier = () => new Date(2026, 10, 26, 12);
  const active = await mount(first, earlier);
  expect(active.result.current.state.collections.invoicePayments).toHaveLength(1);
  expect(active.result.current.state.collections.accounts[0].name).toBe('Mantida');
  await active.unmount();
  const next = await mount(second, earlier);
  expect(next.result.current.state.collections.invoicePayments).toBeUndefined();
  expect(next.result.current.state.collections.accounts[0].name).toBe('Outro perfil');
  expect(await first.read()).toBe(firstRaw);
  expect(await second.read()).toBe(secondRaw);
});

test('Strict Mode lê uma vez e uma leitura tardia da instância desmontada não altera a nova instância', async () => {
  const reading = deferred<string | null>();
  const read = jest.fn(() => Promise.resolve<string | null>(null)).mockReturnValueOnce(reading.promise);
  const write = jest.fn(async () => {});
  const effects: string[] = [];
  let oldExecute: ReturnType<typeof useFinancialCommands> | undefined;
  function Probe() {
    const view = readHooks();
    useLayoutEffect(() => { oldExecute = view.execute; }, [view.execute]);
    useEffect(() => {
      effects.push('setup');
      return () => { effects.push('cleanup'); };
    }, []);
    return <Text>{view.availability.status}</Text>;
  }
  const old = await render(
    <StrictMode><FinancialProvider storage={{ read, write }} now={now}><Probe /></FinancialProvider></StrictMode>,
  );
  expect(screen.getByText('restoring')).toBeOnTheScreen();
  expect(effects).toEqual(['setup', 'cleanup', 'setup']);
  expect(read).toHaveBeenCalledTimes(1);
  await old.unmount();
  const fresh = await mount({ read, write });
  expect(read).toHaveBeenCalledTimes(2);
  expect(fresh.result.current.availability.status).toBe('ready');
  await act(() => { reading.resolve(raw); });
  expect(fresh.result.current.state).toBe(initialFinancialState);
  await expect(oldExecute?.(command)).resolves.toEqual({ status: 'failed', reason: 'unmounted' });
  expect(write).not.toHaveBeenCalled();
});

test('aguarda o commit da restauração quando um consumidor suspende', async () => {
  const reading = deferred<string | null>();
  const suspension = deferred<void>();
  const read = jest.fn(() => reading.promise);
  const write = jest.fn(async () => {});
  let execute: ReturnType<typeof useFinancialCommands> | undefined;
  function Consumer() {
    const view = readHooks();
    useLayoutEffect(() => { execute = view.execute; }, [view.execute]);
    if (view.availability.status === 'ready') use(suspension.promise);
    return <Text>{view.availability.status}: {view.state.lastSequence}</Text>;
  }
  await render(
    <Suspense fallback={<Text>Suspenso</Text>}>
      <FinancialProvider storage={{ read, write }} now={now}><Consumer /></FinancialProvider>
    </Suspense>,
  );
  const run = execute;
  if (!run) throw new Error('Comando indisponível no teste.');
  expect(screen.getByText('restoring: 0')).toBeOnTheScreen();
  await act(() => { reading.resolve(raw); });
  expect(screen.getByText('Suspenso')).toBeOnTheScreen();
  await expect(run(command)).resolves.toEqual({ status: 'unavailable', reason: 'restoring' });
  await act(() => { suspension.resolve(); });
  expect(screen.getByText('ready: 10')).toBeOnTheScreen();
  expect(write).not.toHaveBeenCalled();
  expect(await create(run)).toMatchObject({ status: 'applied', state: { lastSequence: 11 } });
  expect(read).toHaveBeenCalledTimes(1);
  expect(write).toHaveBeenCalledTimes(1);
});
