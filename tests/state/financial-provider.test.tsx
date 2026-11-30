import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { StrictMode, Suspense, use, useEffect, useLayoutEffect, type PropsWithChildren } from 'react';
import { Text } from 'react-native';

import RootLayout from '@/app/_layout';
import { DomainError, localDate, moneyFromCents } from '@/domain';
import type { FinancialCommand } from '@/state/financial-actions';
import { FinancialProvider, useFinancialCommands, useFinancialRestoration, useFinancialState, type FinancialCommandResult } from '@/state/financial-provider';
import { financialReducer } from '@/state/financial-reducer';
import { selectAccountBalance, selectRecordById, selectRecords } from '@/state/financial-selectors';
import { initialFinancialState, type FinancialState } from '@/state/financial-state';

// A animação nativa é independente da navegação e do ciclo do provedor.
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));
jest.mock('@/auth/native-auth', () => ({
  localAuth: { restore: async () => ({ id: 'test-account', name: 'Conta de teste', email: 'teste@example.com' }) },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

jest.mock('@/state/financial-reducer', () => {
  const actual = jest.requireActual<typeof import('@/state/financial-reducer')>('@/state/financial-reducer');
  return { ...actual, financialReducer: jest.fn(actual.financialReducer) };
});

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(AsyncStorage.setItem).mockClear();
});

const day = localDate('2026-11-27');
const now = () => new Date(2026, 10, 27, 12);
const account = {
  type: 'create', kind: 'account',
  input: { name: 'Carteira', openingDate: day, openingBalance: moneyFromCents(500) },
} as const;
const card = {
  type: 'create', kind: 'card', input: { name: 'Cartão', accountId: 'account:1' },
} as const;

function Wrapper({ children }: PropsWithChildren) {
  return <FinancialProvider now={now}>{children}</FinancialProvider>;
}

function WhenReady({ children }: PropsWithChildren) {
  return useFinancialRestoration().availability.status === 'ready' ? children : null;
}

async function setup() {
  return renderHook(() => ({ state: useFinancialState(), execute: useFinancialCommands() }), { wrapper: Wrapper });
}

async function send(execute: ReturnType<typeof useFinancialCommands>, command: FinancialCommand) {
  const scheduled: ReturnType<typeof execute>[] = [];
  await act(() => { scheduled.push(execute(command)); });
  return scheduled[0];
}

test.each([
  [useFinancialState, 'useFinancialState'],
  [useFinancialCommands, 'useFinancialCommands'],
] as const)('exige o provedor para %s', async (hook, name) => {
  await expect(renderHook(() => { hook(); })).rejects.toThrow(`${name} deve ser usado dentro de FinancialProvider.`);
});

test('compartilha os seis registros iniciais e observa a mesma publicação em dois consumidores', async () => {
  const observed: Record<string, FinancialState> = {};
  const executions: Record<string, ReturnType<typeof useFinancialCommands>> = {};
  function Consumer({ label }: { label: string }) {
    const state = useFinancialState();
    const execute = useFinancialCommands();
    useLayoutEffect(() => {
      observed[label] = state;
      executions[label] = execute;
    }, [state, execute, label]);
    return <Text>{label}: {selectRecords(state, 'accounts').length}</Text>;
  }

  await render(<Wrapper><Consumer label="A" /><Consumer label="B" /></Wrapper>);
  expect(observed.A).toBe(observed.B);
  expect(observed.A).toEqual({
    collections: { accounts: [], cards: [], transactions: [], budgets: [], goals: [], goalMovements: [] },
    lastSequence: 0,
  });
  const execute = executions.A;
  expect(executions.B).toBe(execute);
  let outcome: ReturnType<typeof execute> | undefined;
  let observedAtSuccess: FinancialState | undefined;
  const callback = jest.fn();
  await act(() => {
    outcome = execute(account);
    void outcome.then((result) => {
      observedAtSuccess = observed.B;
      callback(result);
    });
    expect(callback).not.toHaveBeenCalled();
    expect(observed.B).toBe(initialFinancialState);
  });
  const result = await outcome;
  expect(result).toEqual({ status: 'applied', state: observed.A });
  if (result?.status !== 'applied') throw new Error('Criação não aplicada.');
  expect(result.state).toBe(observedAtSuccess);
  expect(observed.B).toBe(observed.A);
  expect(screen.getByText('A: 1')).toBeOnTheScreen();
  expect(screen.getByText('B: 1')).toBeOnTheScreen();
  expect(executions.A).toBe(execute);
  expect(executions.B).toBe(execute);
});

test('cria, edita e exclui com seletores atualizados e preserva a base rejeitada', async () => {
  const { result } = await setup();
  const execute = result.current.execute;
  expect(await send(execute, account)).toEqual({ status: 'applied', state: result.current.state });
  const base = result.current.state;
  const rejected = await send(execute, { ...card, input: { ...card.input, accountId: 'account:99' } });
  expect(rejected).toMatchObject({
    status: 'rejected',
    error: { code: 'MISSING_REFERENCE', field: 'accountId', message: 'A conta do cartão não existe.' },
  });
  if (rejected.status !== 'rejected') throw new Error('Rejeição esperada.');
  expect(rejected.error).toBeInstanceOf(DomainError);
  expect(result.current.state).toBe(base);
  expect(base.lastSequence).toBe(1);
  expect(selectAccountBalance(base, 'account:1')).toBe(500);

  expect((await send(execute, {
    type: 'update', kind: 'account', id: 'account:1',
    input: { ...account.input, openingBalance: moneyFromCents(800) },
  })).status).toBe('applied');
  expect(selectAccountBalance(result.current.state, 'account:1')).toBe(800);
  expect(result.current.state.lastSequence).toBe(1);
  expect((await send(execute, { type: 'delete', kind: 'account', id: 'account:1' })).status).toBe('applied');
  expect(selectRecordById(result.current.state, 'accounts', 'account:1')).toBeUndefined();
  expect(result.current.state.lastSequence).toBe(1);
});

test('captura uma criação antes de qualquer processamento da fila', async () => {
  const { result } = await setup();
  const command = { ...account, input: { ...account.input, name: String(account.input.name), type: 'wallet' as const } };
  let pending: Promise<FinancialCommandResult> | undefined;
  await act(() => {
    pending = result.current.execute(command);
    command.input.name = 'Nome alterado';
    command.input.openingBalance = moneyFromCents(900);
    expect(result.current.state).toBe(initialFinancialState);
  });
  expect((await pending)?.status).toBe('applied');
  expect(result.current.state.collections.accounts[0]).toMatchObject({
    id: 'account:1', name: 'Carteira', openingBalance: 500, type: 'wallet',
  });
  expect(command.input.name).toBe('Nome alterado');
  expect(Object.isFrozen(command)).toBe(false);
  expect(Object.isFrozen(command.input)).toBe(false);
});

test('captura edição, origem aninhada, movimento e exclusão enquanto aguardam em ordem FIFO', async () => {
  const { result } = await setup();
  const execute = result.current.execute;
  await send(execute, account);
  await send(execute, { ...account, input: { ...account.input, name: 'Segunda' } });
  await send(execute, {
    type: 'create', kind: 'goal', input: { name: 'Viagem', targetAmount: moneyFromCents(100) },
  });
  const id: { id: `account:${number}` } = { id: 'account:1' };
  const update = { type: 'update' as const, kind: 'account' as const, ...id, input: { ...account.input, name: 'Editada' } };
  const source: { kind: 'account'; id: `account:${number}` } = { kind: 'account', id: 'account:1' };
  const expense = {
    type: 'create', kind: 'transaction', input: {
      type: 'expense', amount: moneyFromCents(50), categoryId: 'cat:food', date: day, source, description: 'Mercado',
    },
  } as const;
  const movementInput: Extract<FinancialCommand, { type: 'record-movement' }>['input'] = {
    kind: 'contribution', accountId: 'account:1', goalId: 'goal:3', amount: moneyFromCents(100),
  };
  const movement = { type: 'record-movement' as const, input: { ...movementInput } };
  const remove = { type: 'delete' as const, kind: 'account' as const, ...id };
  remove.id = 'account:2';
  const pending: Promise<FinancialCommandResult>[] = [];
  await act(async () => {
    pending.push(execute(update), execute(expense), execute(movement), execute(remove));
    update.id = 'account:2';
    update.input.name = 'Nome tardio';
    await Promise.resolve();
    expect(result.current.state.lastSequence).toBe(3);
    source.id = 'account:2';
    movement.input.amount = moneyFromCents(200);
    remove.id = 'account:1';
  });
  const outcomes = await Promise.all(pending);
  expect(outcomes.map((outcome) => outcome.status === 'applied' && outcome.state.lastSequence)).toEqual([3, 4, 5, 5]);
  const { collections, lastSequence } = result.current.state;
  expect(collections.accounts.map(({ id: accountId, name }) => [accountId, name])).toEqual([['account:1', 'Editada']]);
  expect(collections.transactions[0]).toMatchObject({
    id: 'transaction:4', source: { kind: 'account', id: 'account:1' }, description: 'Mercado',
  });
  expect(collections.transactions[0].source).not.toBe(source);
  expect(collections.goalMovements[0]).toMatchObject({ id: 'goal-movement:5', amount: 100, goalId: 'goal:3' });
  expect(lastSequence).toBe(5);
});

test('rejeita acessores na captura sem executá-los e sem consumir sequência', async () => {
  const { result } = await setup();
  const getter = jest.fn(() => 'Nome');
  const accessor = { ...account, input: { ...account.input } };
  Object.defineProperty(accessor.input, 'name', { get: getter });
  const descriptor = Object.getOwnPropertyDescriptor(accessor.input, 'name');
  const source = { kind: 'account', id: 'account:1' } as const;
  Object.defineProperty(source, 'id', { get: getter });
  const transaction = {
    type: 'create', kind: 'transaction', input: {
      type: 'expense', amount: moneyFromCents(10), categoryId: 'cat:food', date: day, source,
    },
  } as const;
  const describeFailure = { status: 'rejected', error: { code: 'INVALID_DATA' } };
  expect(await result.current.execute(accessor)).toMatchObject({
    ...describeFailure, error: { ...describeFailure.error, field: 'input' },
  });
  expect(await result.current.execute(transaction)).toMatchObject({
    ...describeFailure, error: { ...describeFailure.error, field: 'source' },
  });
  expect(getter).not.toHaveBeenCalled();
  expect(Object.getOwnPropertyDescriptor(accessor.input, 'name')).toEqual(descriptor);
  const error = new Error('Falha na leitura de descritores');
  const unreadable = new Proxy(account, { ownKeys() { throw error; } });
  const failure = await result.current.execute(unreadable);
  expect(failure).toEqual({ status: 'failed', reason: 'unexpected', error });
  if (failure.status !== 'failed' || failure.reason !== 'unexpected') throw new Error('Falha inesperada esperada.');
  expect(failure.error).toBe(error);
  expect(result.current.state).toBe(initialFinancialState);
  expect(await send(result.current.execute, account)).toMatchObject({
    status: 'applied', state: { lastSequence: 1, collections: { accounts: [expect.objectContaining({ id: 'account:1' })] } },
  });
});

test('processa pedidos consecutivos em ordem, inclusive após uma rejeição', async () => {
  const { result } = await setup();
  const results: Promise<FinancialCommandResult>[] = [];
  const received: string[] = [];
  const commands: FinancialCommand[] = [
    account,
    { ...account, input: { ...account.input, name: 'Outra' } },
    { ...card, input: { ...card.input, accountId: 'account:99' } },
    card,
  ];
  await act(() => {
    for (const [index, command] of commands.entries()) {
      const pending = result.current.execute(command);
      results.push(pending);
      void pending.then(({ status }) => received.push(`${index}:${status}`));
    }
    expect(result.current.state).toBe(initialFinancialState);
  });
  const [first, second, rejected, last] = await Promise.all(results);
  expect(received).toEqual(['0:applied', '1:applied', '2:rejected', '3:applied']);
  expect(first).toMatchObject({ status: 'applied', state: { lastSequence: 1 } });
  expect(second).toMatchObject({ status: 'applied', state: { lastSequence: 2 } });
  expect(rejected.status).toBe('rejected');
  expect(last).toEqual({ status: 'applied', state: result.current.state });
  expect(result.current.state.collections.accounts.map(({ id, name }) => [id, name]))
    .toEqual([['account:1', 'Carteira'], ['account:2', 'Outra']]);
  expect(result.current.state.collections.cards.map(({ id }) => id)).toEqual(['card:3']);
  expect(result.current.state.lastSequence).toBe(3);
});

test('confirma falhas de publicação sem alterar o estado e continua processando', async () => {
  const { result } = await setup();
  const error = new Error('Falha inesperada do reducer');
  const reducer = jest.mocked(financialReducer);
  // Força os dois desfechos raros pelo limite do módulo, preservando o React real.
  reducer.mockImplementationOnce((state) => state).mockImplementationOnce(() => { throw error; });

  const results: Array<ReturnType<typeof result.current.execute>> = [];
  await act(() => {
    results.push(result.current.execute(account), result.current.execute(account), result.current.execute(account));
  });
  expect(await Promise.all(results)).toEqual([
    { status: 'failed', reason: 'not-applied' },
    { status: 'failed', reason: 'unexpected', error },
    { status: 'applied', state: result.current.state },
  ]);
  expect(result.current.state.collections.accounts.map(({ id }) => id)).toEqual(['account:1']);
  expect(result.current.state.lastSequence).toBe(1);
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
});

test('preserva a falha de preparação e prossegue com a fila', async () => {
  const error = new Error('Falha do relógio');
  const clock = jest.fn(now).mockImplementationOnce(() => { throw error; })
    .mockReturnValueOnce(new Date(NaN));
  const { result } = await renderHook(() => ({ state: useFinancialState(), execute: useFinancialCommands() }), {
    wrapper: ({ children }) => <FinancialProvider now={clock}>{children}</FinancialProvider>,
  });
  const pending: Array<ReturnType<typeof result.current.execute>> = [];
  await act(() => {
    pending.push(result.current.execute(account), result.current.execute(account), result.current.execute(account));
  });
  expect(await Promise.all(pending)).toEqual([
    { status: 'failed', reason: 'unexpected', error },
    { status: 'failed', reason: 'unexpected', error: expect.objectContaining({ code: 'INVALID_DATA', field: 'date' }) },
    { status: 'applied', state: result.current.state },
  ]);
  expect(result.current.state.lastSequence).toBe(1);
  expect(result.current.state.collections.accounts.map(({ id }) => id)).toEqual(['account:1']);
  expect(clock).toHaveBeenCalledTimes(3);
});

test('mantém a fila durante a repetição de efeitos em Strict Mode sem duplicar a operação', async () => {
  const effects: string[] = [];
  const pending: Promise<FinancialCommandResult>[] = [];
  function Consumer() {
    const execute = useFinancialCommands();
    const state = useFinancialState();
    useEffect(() => {
      effects.push('setup');
      if (pending.length === 0) pending.push(execute(account));
      return () => { effects.push('cleanup'); };
    }, [execute]);
    return <Text>{state.collections.accounts.map(({ id }) => id).join(',')}</Text>;
  }
  const clock = jest.fn(now);
  const { unmount } = await render(<StrictMode><FinancialProvider now={clock}><WhenReady><Consumer /></WhenReady></FinancialProvider></StrictMode>);
  expect(effects).toEqual(['setup', 'cleanup', 'setup']);
  expect(await pending[0]).toMatchObject({ status: 'applied', state: { lastSequence: 1 } });
  expect(clock).toHaveBeenCalledTimes(1);
  expect(screen.getByText('account:1')).toBeOnTheScreen();
  await unmount();
  expect(effects).toEqual(['setup', 'cleanup', 'setup', 'cleanup']);
});

test('em Strict Mode preserva a ordem de dois pedidos intencionais, um por setup', async () => {
  const pending: Promise<FinancialCommandResult>[] = [];
  const effects: string[] = [];
  function Consumer() {
    const execute = useFinancialCommands();
    const state = useFinancialState();
    useEffect(() => {
      effects.push('setup');
      pending.push(execute({ ...account, input: { ...account.input, name: `Pedido ${pending.length + 1}` } }));
      return () => { effects.push('cleanup'); };
    }, [execute]);
    return <Text>{state.collections.accounts.map(({ id, name }) => `${id} ${name}`).join(', ')}</Text>;
  }
  const clock = jest.fn(now);
  const { unmount } = await render(<StrictMode><FinancialProvider now={clock}><WhenReady><Consumer /></WhenReady></FinancialProvider></StrictMode>);
  expect(effects).toEqual(['setup', 'cleanup', 'setup']);
  expect(pending).toHaveLength(2);
  expect((await Promise.all(pending)).map((outcome) => outcome.status === 'applied' && outcome.state.lastSequence)).toEqual([1, 2]);
  expect(clock).toHaveBeenCalledTimes(2);
  expect(screen.getByText('account:1 Pedido 1, account:2 Pedido 2')).toBeOnTheScreen();
  await unmount();
  expect(effects).toEqual(['setup', 'cleanup', 'setup', 'cleanup']);
});

test('em Strict Mode repete resultados de falha de publicação e mantém a base até o sucesso', async () => {
  const reducer = jest.mocked(financialReducer);
  const actual = jest.requireActual<typeof import('@/state/financial-reducer')>('@/state/financial-reducer').financialReducer;
  const error = new Error('Falha estável');
  const bases: FinancialState[] = [];
  const linked: string[] = [];
  const settled = new Set<string>();
  const settlementObservedByReducer: boolean[] = [];
  reducer.mockImplementation((state, action) => {
    const name = action.next.collections.accounts[0]?.name;
    if (name !== 'Recusar' && name !== 'Falhar') return actual(state, action);
    bases.push(state);
    linked.push(name);
    settlementObservedByReducer.push(settled.has(name));
    if (name === 'Falhar') throw error;
    return state;
  });
  function StrictWrapper({ children }: PropsWithChildren) {
    return <StrictMode><Wrapper>{children}</Wrapper></StrictMode>;
  }
  try {
    const { result } = await renderHook(() => ({ state: useFinancialState(), execute: useFinancialCommands() }), { wrapper: StrictWrapper });
    const pending: Promise<FinancialCommandResult>[] = [];
    for (const name of ['Recusar', 'Falhar']) {
      await act(() => {
        const request = result.current.execute({ ...account, input: { ...account.input, name } });
        pending.push(request);
        void request.then(() => settled.add(name));
      });
      expect(result.current.state).toBe(initialFinancialState);
    }
    expect(await Promise.all(pending)).toEqual([
      { status: 'failed', reason: 'not-applied' },
      { status: 'failed', reason: 'unexpected', error },
    ]);
    expect(settled).toEqual(new Set(['Recusar', 'Falhar']));
    expect(settlementObservedByReducer).toEqual(linked.map(() => false));
    expect(linked.filter((name) => name === 'Recusar').length).toBeGreaterThanOrEqual(2);
    expect(linked.filter((name) => name === 'Falhar').length).toBeGreaterThanOrEqual(2);
    expect(bases.every((base) => base === initialFinancialState)).toBe(true);
    expect(await send(result.current.execute, account)).toMatchObject({ status: 'applied', state: { lastSequence: 1 } });
  } finally {
    reducer.mockImplementation(actual);
  }
});

test('conclui pedidos pendentes e impede publicação e execução após desmontagem', async () => {
  const clock = jest.fn(now);
  const { result, unmount } = await renderHook(() => ({ state: useFinancialState(), execute: useFinancialCommands() }), {
    wrapper: ({ children }) => <FinancialProvider now={clock}>{children}</FinancialProvider>,
  });
  const reducer = jest.mocked(financialReducer);
  const execute = result.current.execute;
  const pending: Array<ReturnType<typeof execute>> = [];
  await act(async () => {
    pending.push(execute(account), execute(account));
    // A primeira microtarefa despacha; a fila ainda aguarda o commit.
    await Promise.resolve();
    expect(clock).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe(initialFinancialState);
    await unmount();
  });
  const cancelled = { status: 'failed', reason: 'unmounted' };
  expect(await Promise.all(pending)).toEqual([cancelled, cancelled]);
  const calls = reducer.mock.calls.length;
  await expect(execute(account)).resolves.toEqual(cancelled);
  expect(reducer).toHaveBeenCalledTimes(calls);
  expect(clock).toHaveBeenCalledTimes(1);
});

test('encerra chamadas feitas durante a limpeza e isola uma nova instância de referências antigas', async () => {
  const attempts: Promise<FinancialCommandResult>[] = [];
  let oldExecute: ReturnType<typeof useFinancialCommands> | undefined;
  function Consumer() {
    const execute = useFinancialCommands();
    useLayoutEffect(() => {
      oldExecute = execute;
      return () => { attempts.push(execute(account)); };
    }, [execute]);
    return null;
  }
  const clock = jest.fn(now);
  const mounted = await render(<FinancialProvider now={clock}><Consumer /></FinancialProvider>);
  await mounted.unmount();
  expect(attempts).toHaveLength(1);
  expect(await attempts[0]).toEqual({ status: 'failed', reason: 'unmounted' });
  expect(clock).not.toHaveBeenCalled();

  const { result } = await setup();
  expect(await oldExecute?.(account)).toEqual({ status: 'failed', reason: 'unmounted' });
  expect(result.current.state).toBe(initialFinancialState);
  expect(await send(result.current.execute, account)).toMatchObject({ status: 'applied', state: { lastSequence: 1 } });
});

test('aguarda a publicação suspensa antes de preparar o próximo pedido e retoma após liberar', async () => {
  let release: () => void = () => { throw new Error('Suspensão não iniciada.'); };
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const effects: string[] = [];
  const completed: string[] = [];
  const clock = jest.fn(now);
  let execute: ReturnType<typeof useFinancialCommands> | undefined;
  function Consumer() {
    const run = useFinancialCommands();
    const state = useFinancialState();
    useLayoutEffect(() => {
      effects.push('setup');
      execute = run;
      return () => { effects.push('cleanup'); };
    }, [run]);
    if (state.lastSequence > 0) use(gate);
    return <Text>Sequência {state.lastSequence}</Text>;
  }
  const { unmount } = await render(
    <Suspense fallback={<Text>Aguardando publicação</Text>}>
      <FinancialProvider now={clock}><Consumer /></FinancialProvider>
    </Suspense>,
  );
  const run = execute;
  if (!run) throw new Error('Consumidor sem acesso ao provedor.');
  const pending: Promise<FinancialCommandResult>[] = [];
  await act(() => {
    pending.push(run(account), run({ ...account, input: { ...account.input, name: 'Segunda' } }));
    for (const request of pending) void request.then(({ status }) => completed.push(status));
  });
  expect(screen.getByText('Aguardando publicação')).toBeOnTheScreen();
  expect(effects).toEqual(['setup', 'cleanup']);
  expect(completed).toEqual([]);
  expect(clock).toHaveBeenCalledTimes(1);
  await act(async () => { release(); });
  expect((await Promise.all(pending)).map((outcome) => outcome.status === 'applied' && outcome.state.lastSequence)).toEqual([1, 2]);
  expect(completed).toEqual(['applied', 'applied']);
  expect(effects).toEqual(['setup', 'cleanup', 'setup']);
  expect(clock).toHaveBeenCalledTimes(2);
  expect(screen.getByText('Sequência 2')).toBeOnTheScreen();
  await unmount();
});

test('usa a data civil do mesmo instante UTC capturado no processamento', async () => {
  const instant = new Date('2026-11-28T01:00:00.000Z');
  // Simula os getters locais de UTC-03 sem depender do fuso do processo Jest.
  jest.spyOn(instant, 'getDate').mockReturnValue(27);
  jest.spyOn(instant, 'getMonth').mockReturnValue(10);
  jest.spyOn(instant, 'getFullYear').mockReturnValue(2026);
  const clock = jest.fn(() => instant);
  const { result } = await renderHook(() => ({ state: useFinancialState(), execute: useFinancialCommands() }), {
    wrapper: ({ children }) => <FinancialProvider now={clock}>{children}</FinancialProvider>,
  });
  await send(result.current.execute, account);
  await send(result.current.execute, {
    type: 'create', kind: 'goal', input: { name: 'Viagem', targetAmount: moneyFromCents(100) },
  });
  await send(result.current.execute, {
    type: 'record-movement', input: { kind: 'contribution', accountId: 'account:1', goalId: 'goal:2', amount: moneyFromCents(100) },
  });
  expect(result.current.state.collections.goalMovements[0]).toMatchObject({
    date: '2026-11-27', createdAt: '2026-11-28T01:00:00.000Z',
  });
  expect(clock).toHaveBeenCalledTimes(3);
});

test('preserva o estado do layout raiz ao navegar entre grupos de rotas simuladas', async () => {
  let execute: ReturnType<typeof useFinancialCommands> | undefined;

  function Home() {
    const run = useFinancialCommands();
    useLayoutEffect(() => { execute = run; }, [run]);
    return <Text>Início simulado</Text>;
  }

  function Accounts() {
    const state = useFinancialState();
    return <Text>{selectRecordById(state, 'accounts', 'account:1')?.name ?? 'Sem conta'}</Text>;
  }

  try {
    const navigation = await renderRouter({
      _layout: RootLayout, '(tabs)/index': Home, '(complementares)/contas': Accounts,
      '(tabs)/_layout': () => <Stack />, '(complementares)/_layout': () => <Stack />,
      login: () => null, cadastro: () => null, perfil: () => null,
    });
    // renderRouter ativa timers falsos, inclusive para as microtarefas do provedor.
    jest.setSystemTime(now());
    await act(() => { jest.runAllTicks(); });
    expect(screen.getByText('Início simulado')).toBeOnTheScreen();
    const run = execute;
    if (!run) throw new Error('A rota inicial não recebeu os comandos.');
    let pending: Promise<FinancialCommandResult> | undefined;
    await act(() => {
      pending = run(account);
      jest.runAllTicks();
    });
    expect((await pending)?.status).toBe('applied');
    await act(() => { router.push('/contas'); });
    expect(navigation.getPathname()).toBe('/contas');
    expect(screen.getByText('Carteira')).toBeOnTheScreen();
    await navigation.unmount();
    jest.runAllTicks();
  } finally {
    jest.useRealTimers();
  }
});
