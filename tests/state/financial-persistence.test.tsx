import { act, render, renderHook, screen } from '@testing-library/react-native';
import { StrictMode, Suspense, use, useEffect, useLayoutEffect, type PropsWithChildren } from 'react';
import { Text } from 'react-native';

import { localDate, moneyFromCents, yearMonth } from '@/domain';
import { deserializeFinancialSnapshot, serializeFinancialSnapshot } from '@/persistence/financial-snapshot';
import type { FinancialStorage } from '@/persistence/financial-storage';
import type { FinancialCommand } from '@/state/financial-actions';
import {
  FinancialProvider, useFinancialCommands, useFinancialPersistence, useFinancialRestoration, useFinancialState,
  type FinancialCommandResult,
} from '@/state/financial-provider';
import {
  selectAccountBalance, selectAccountReserve, selectAvailableBalance, selectBudgetUsage, selectCardAccount,
  selectGoalMovements, selectGoalProgress, selectGoalReserve, selectNetWorth, selectTransactionAccount, selectTransactionTotal,
} from '@/state/financial-selectors';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

jest.mock('@/persistence/financial-snapshot', () => {
  const actual = jest.requireActual<typeof import('@/persistence/financial-snapshot')>('@/persistence/financial-snapshot');
  return { ...actual, serializeFinancialSnapshot: jest.fn(actual.serializeFinancialSnapshot) };
});

const serializer = jest.mocked(serializeFinancialSnapshot);
const realSerializer = jest.requireActual<typeof import('@/persistence/financial-snapshot')>('@/persistence/financial-snapshot').serializeFinancialSnapshot;
afterEach(() => serializer.mockReset().mockImplementation(realSerializer));

const day = localDate('2026-11-27');
const now = () => new Date(2026, 10, 27, 12);
const account = {
  type: 'create', kind: 'account',
  input: { name: 'Conta', openingBalance: moneyFromCents(1000), openingDate: day },
} as const;
const edit = {
  type: 'update', kind: 'account', id: 'account:1', input: { ...account.input, name: 'Editada' },
} as const;

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((fulfill, fail) => { resolve = fulfill; reject = fail; });
  return { promise, resolve, reject };
}

function makeStorage(deferWrites = false) {
  let disk: string | null = null;
  const calls: ReturnType<typeof deferred>[] = [];
  return {
    read: jest.fn(async () => disk),
    write: jest.fn(async (content: string) => {
      if (deferWrites) {
        const gate = deferred();
        calls.push(gate);
        await gate.promise;
      }
      disk = content;
    }),
    calls,
  };
}

function useView() {
  return {
    ...useFinancialPersistence(),
    restoration: useFinancialRestoration(),
    state: useFinancialState(),
    execute: useFinancialCommands(),
  };
}

function mount(storage: FinancialStorage, storageIdentity?: object, clock = now) {
  const wrapper = ({ children }: PropsWithChildren) => (
    <FinancialProvider now={clock} storage={storage} storageIdentity={storageIdentity}>{children}</FinancialProvider>
  );
  return renderHook(useView, { wrapper });
}

async function send(execute: ReturnType<typeof useFinancialCommands>, ...commands: FinancialCommand[]) {
  const pending: Promise<FinancialCommandResult>[] = [];
  await act(() => { pending.push(...commands.map(execute)); });
  return Promise.all(pending);
}

test('bloqueia a saída com comando enfileirado e impede novas operações durante o logout', async () => {
  const storage = makeStorage();
  const { result } = await mount(storage);
  const close = deferred();
  const logout = jest.fn(() => close.promise);
  let queuedExit!: Promise<boolean>;
  await act(() => {
    void result.current.execute(account);
    queuedExit = result.current.closeSession(logout);
  });
  await expect(queuedExit).resolves.toBe(false);
  expect(logout).not.toHaveBeenCalled();
  expect(result.current.persistence.status).toBe('synced');

  const leaving = result.current.closeSession(logout);
  await expect(result.current.closeSession(logout)).resolves.toBe(false);
  await expect(result.current.execute(edit)).resolves.toEqual({ status: 'unavailable', reason: 'closing-session' });
  expect(logout).toHaveBeenCalledTimes(1);
  close.reject(new Error('Falha ao remover a sessão'));
  await expect(leaving).rejects.toThrow('Falha ao remover a sessão');
  expect(await send(result.current.execute, edit)).toMatchObject([{ status: 'applied' }]);
});

test('em Strict Mode não grava na montagem ou rejeição e separa commit de escrita confirmada', async () => {
  const storage = makeStorage(true);
  const effects: string[] = [];
  let view: ReturnType<typeof useView> | undefined;
  function Consumer() {
    const current = useView();
    useLayoutEffect(() => { view = current; });
    useEffect(() => {
      effects.push('setup');
      return () => { effects.push('cleanup'); };
    }, []);
    return null;
  }
  await render(<StrictMode><FinancialProvider now={now} storage={storage}><Consumer /></FinancialProvider></StrictMode>);
  expect(effects).toEqual(['setup', 'cleanup', 'setup']);
  expect(storage.read).toHaveBeenCalledTimes(1);
  expect(view?.persistence).toEqual({ status: 'synced', hasSnapshot: false, confirmedRevision: 0, persistedRevision: null });
  if (!view) throw new Error('Consumidor não montado.');
  const execute = view.execute;
  expect(await send(execute, { type: 'delete', kind: 'account', id: 'account:1' })).toMatchObject([{ status: 'rejected' }]);
  expect(storage.write).not.toHaveBeenCalled();
  expect(await send(execute, account)).toMatchObject([{ status: 'applied', state: { lastSequence: 1 } }]);
  expect(view.persistence).toEqual({ status: 'pending', confirmedRevision: 1, persistedRevision: null });
  expect(storage.write).toHaveBeenCalledTimes(1);
  await act(() => { storage.calls[0].resolve(); });
  expect(view.persistence).toEqual({ status: 'synced', hasSnapshot: true, confirmedRevision: 1, persistedRevision: 1 });
  expect(storage.write).toHaveBeenCalledTimes(1);
});

test('uma falha permanece explícita e a remontagem recupera a edição sem reler o disco antigo', async () => {
  const storage = makeStorage(true);
  const identity = {};
  const old = await mount(storage, identity);
  expect(await send(old.result.current.execute, account)).toMatchObject([{ status: 'applied' }]);
  await act(() => { storage.calls[0].reject(new Error('Mensagem privada do backend')); });
  expect(old.result.current.persistence).toEqual({ status: 'failed', code: 'WRITE_FAILED', confirmedRevision: 1, persistedRevision: null });
  expect(await send(old.result.current.execute, edit)).toMatchObject([{ status: 'applied', state: { lastSequence: 1 } }]);
  await old.unmount();

  const fresh = await mount({ read: storage.read, write: storage.write }, identity);
  expect(fresh.result.current.restoration.availability.status).toBe('ready');
  expect(fresh.result.current.state.collections.accounts.map(({ name }) => name)).toEqual(['Editada']);
  expect(fresh.result.current.persistence).toEqual({ status: 'failed', code: 'WRITE_FAILED', confirmedRevision: 2, persistedRevision: null });
  expect(storage.read).toHaveBeenCalledTimes(1);
  const base = fresh.result.current.state;
  await act(() => {
    expect(fresh.result.current.retry()).toBe(true);
    expect(fresh.result.current.retry()).toBe(false);
  });
  expect(fresh.result.current.persistence.status).toBe('pending');
  expect(fresh.result.current.state).toBe(base);
  expect(deserializeFinancialSnapshot(storage.write.mock.calls[1][0])).toEqual(base);
  await act(() => { storage.calls[1].resolve(); });
  expect(fresh.result.current.persistence).toMatchObject({ status: 'synced', persistedRevision: 2 });
  expect(fresh.result.current.state.lastSequence).toBe(1);
});

test('a remontagem espera a gravação em curso e a exclusão pendente', async () => {
  const storage = makeStorage(true);
  const old = await mount(storage);
  await send(old.result.current.execute, account);
  await send(old.result.current.execute, edit, { type: 'delete', kind: 'account', id: 'account:1' });
  expect(storage.write).toHaveBeenCalledTimes(1);
  await old.unmount();
  const fresh = await mount(storage);
  expect(fresh.result.current.persistence).toEqual({ status: 'unavailable', reason: 'restoring' });
  expect(storage.read).toHaveBeenCalledTimes(1);
  await act(() => { storage.calls[0].resolve(); });
  expect(storage.write).toHaveBeenCalledTimes(2);
  expect(storage.read).toHaveBeenCalledTimes(1);
  expect(deserializeFinancialSnapshot(storage.write.mock.calls[1][0]).collections.accounts).toEqual([]);
  await act(() => { storage.calls[1].resolve(); });
  expect(fresh.result.current.restoration.availability.status).toBe('ready');
  expect(fresh.result.current.state.collections.accounts).toEqual([]);
  expect(fresh.result.current.state.lastSequence).toBe(1);
  expect(fresh.result.current.persistence).toMatchObject({ status: 'synced', hasSnapshot: true, persistedRevision: 3 });
  expect(await send(fresh.result.current.execute, account)).toMatchObject([{ status: 'applied', state: { lastSequence: 2 } }]);
  expect(fresh.result.current.state.collections.accounts[0].id).toBe('account:2');
  await act(() => { storage.calls[2].resolve(); });
});

test('uma segunda instância da mesma chave só pode restaurar após a primeira liberar a coordenação', async () => {
  const storage = makeStorage();
  const identity = {};
  const old = await mount(storage, identity);
  const fresh = await mount({ read: storage.read, write: storage.write }, identity);
  expect(fresh.result.current.restoration.availability).toEqual({
    status: 'failed', error: { kind: 'storage', code: 'STORAGE_IN_USE' },
  });
  expect(fresh.result.current.persistence).toEqual({ status: 'unavailable', reason: 'restore-failed' });
  expect(fresh.result.current.retry()).toBe(false);
  expect(storage.read).toHaveBeenCalledTimes(1);
  await send(old.result.current.execute, account);
  await old.unmount();
  await act(() => { expect(fresh.result.current.restoration.retry()).toBe(true); });
  expect(fresh.result.current.state.collections.accounts.map(({ id }) => id)).toEqual(['account:1']);
  expect(fresh.result.current.persistence).toMatchObject({ status: 'synced', persistedRevision: 1 });
  expect(storage.write).toHaveBeenCalledTimes(1);
});

test('Suspense impede gravação da proposta até o commit do estado financeiro', async () => {
  const storage = makeStorage();
  const suspend = deferred();
  let execute: ReturnType<typeof useFinancialCommands> | undefined;
  function Consumer() {
    const view = useView();
    useLayoutEffect(() => { execute = view.execute; }, [view.execute]);
    if (view.state.lastSequence > 0) use(suspend.promise);
    return <Text>Sequência {view.state.lastSequence}</Text>;
  }
  await render(
    <Suspense fallback={<Text>Suspenso</Text>}>
      <FinancialProvider now={now} storage={storage}><Consumer /></FinancialProvider>
    </Suspense>,
  );
  if (!execute) throw new Error('Comando indisponível.');
  const run = execute;
  const pending: Promise<FinancialCommandResult>[] = [];
  await act(() => { pending.push(run(account)); });
  expect(screen.getByText('Suspenso')).toBeOnTheScreen();
  expect(storage.write).not.toHaveBeenCalled();
  await act(() => { suspend.resolve(); });
  expect(await pending[0]).toMatchObject({ status: 'applied' });
  expect(storage.write).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Sequência 1')).toBeOnTheScreen();
});

test('restaura as seis coleções e seus vínculos a partir do último snapshot gravado', async () => {
  const storage = makeStorage();
  const old = await mount(storage);
  const results = await send(old.result.current.execute,
    account,
    { type: 'create', kind: 'card', input: { name: 'Cartão', accountId: 'account:1' } },
    {
      type: 'create', kind: 'transaction', input: {
        type: 'expense', amount: moneyFromCents(100), date: day, categoryId: 'cat:food',
        source: { kind: 'card', id: 'card:2' },
      },
    },
    { type: 'create', kind: 'budget', input: { categoryId: 'cat:food', period: yearMonth('2026-11'), limit: moneyFromCents(400) } },
    { type: 'create', kind: 'goal', input: { name: 'Meta', targetAmount: moneyFromCents(400) } },
    { type: 'record-movement', input: { kind: 'contribution', goalId: 'goal:5', accountId: 'account:1', amount: moneyFromCents(100) } },
  );
  expect(results.map((result) => result.status)).toEqual(Array(6).fill('applied'));
  const direct = {
    type: 'expense', amount: moneyFromCents(80), date: day, categoryId: 'cat:transport',
    source: { kind: 'account', id: 'account:1' },
  } as const;
  const additional = await send(old.result.current.execute,
    { ...account, input: { ...account.input, name: 'Secundária' } },
    { type: 'create', kind: 'transaction', input: {
      ...direct, type: 'income', amount: moneyFromCents(300), categoryId: 'cat:salary',
    } },
    { type: 'create', kind: 'transaction', input: direct },
    { type: 'record-movement', input: {
      kind: 'withdrawal', goalId: 'goal:5', accountId: 'account:1', amount: moneyFromCents(40),
    } },
    { type: 'update', kind: 'transaction', id: 'transaction:9', input: { ...direct, amount: moneyFromCents(120) } },
    { type: 'delete', kind: 'account', id: 'account:1' },
    { type: 'delete', kind: 'account', id: 'account:7' },
  );
  expect(additional.map(({ status }) => status)).toEqual([
    'applied', 'applied', 'applied', 'applied', 'applied', 'rejected', 'applied',
  ]);
  expect(additional[5]).toMatchObject({ error: { code: 'RECORD_IN_USE', field: 'accountId' } });
  const expected = old.result.current.state;
  expect(expected.lastSequence).toBe(10);
  expect(expected.collections.accounts.map(({ id }) => id)).toEqual(['account:1']);
  function indicators(state: typeof expected) {
    return {
      balance: selectAccountBalance(state, 'account:1'),
      income: selectTransactionTotal(state, 'income'),
      expense: selectTransactionTotal(state, 'expense'),
      netWorth: selectNetWorth(state),
      budget: selectBudgetUsage(state, 'budget:4').consumed,
      accountReserve: selectAccountReserve(state, 'account:1'),
      goalReserve: selectGoalReserve(state, 'account:1', 'goal:5'),
      available: selectAvailableBalance(state, 'account:1'),
      progress: selectGoalProgress(state, 'goal:5').accumulated,
      history: selectGoalMovements(state, 'goal:5').map(({ id, kind }) => [id, kind]),
    };
  }
  expect(indicators(expected)).toEqual({
    balance: 1080, income: 300, expense: 220, netWorth: 1080, budget: 100,
    accountReserve: 60, goalReserve: 60, available: 1020, progress: 60,
    history: [['goal-movement:6', 'contribution'], ['goal-movement:10', 'withdrawal']],
  });
  expect(old.result.current.persistence).toMatchObject({ status: 'synced', persistedRevision: 12 });
  const writes = storage.write.mock.calls.length;
  expect(deserializeFinancialSnapshot(storage.write.mock.calls[writes - 1][0])).toEqual(expected);
  await old.unmount();
  const fresh = await mount(storage);
  const restored = fresh.result.current.state;
  expect(restored).toEqual(expected);
  expect(indicators(restored)).toEqual(indicators(expected));
  expect(fresh.result.current.restoration.availability.status).toBe('ready');
  expect(selectCardAccount(restored, 'card:2').id).toBe('account:1');
  expect(selectTransactionAccount(restored, 'transaction:3').id).toBe('account:1');
  expect(restored.collections.goalMovements[0]).toMatchObject({ goalId: 'goal:5', accountId: 'account:1' });
  expect(storage.write).toHaveBeenCalledTimes(writes);
  expect(await send(fresh.result.current.execute, account)).toMatchObject([{ status: 'applied', state: { lastSequence: 11 } }]);
  expect(fresh.result.current.state.collections.accounts[1].id).toBe('account:11');
});

test('remonta em ready durante falha de serialização e grava a revisão mais recente após repetição explícita', async () => {
  const storage = makeStorage();
  const old = await mount(storage);
  expect(old.result.current.restoration.availability.status).toBe('ready');
  serializer.mockImplementation(() => { throw new RangeError('Falha controlada'); });
  expect(await send(old.result.current.execute, account)).toMatchObject([{ status: 'applied' }]);
  const retained = old.result.current.state;
  const firstFailure = { status: 'failed', code: 'WRITE_FAILED', confirmedRevision: 1, persistedRevision: null };
  expect(old.result.current.persistence).toEqual(firstFailure);
  await old.unmount();

  const fresh = await mount(storage);
  expect(fresh.result.current.restoration.availability).toEqual({ status: 'ready' });
  expect(fresh.result.current.state).toEqual(retained);
  expect(Object.isFrozen(fresh.result.current.state.collections.accounts[0])).toBe(true);
  expect(fresh.result.current.persistence).toEqual(firstFailure);
  expect(serializer).toHaveBeenCalledTimes(1);
  await act(() => { expect(fresh.result.current.retry()).toBe(true); });
  expect(fresh.result.current.persistence).toEqual(firstFailure);
  expect(serializer).toHaveBeenCalledTimes(2);
  expect(storage.write).not.toHaveBeenCalled();

  expect(await send(fresh.result.current.execute, account)).toMatchObject([{ status: 'applied', state: { lastSequence: 2 } }]);
  const latest = fresh.result.current.state;
  expect(latest.collections.accounts.map(({ id }) => id)).toEqual(['account:1', 'account:2']);
  expect(fresh.result.current.persistence).toEqual({ ...firstFailure, confirmedRevision: 2 });
  expect(serializer).toHaveBeenCalledTimes(2);
  serializer.mockImplementation(realSerializer);
  await act(() => { expect(fresh.result.current.retry()).toBe(true); });
  expect(fresh.result.current.persistence).toEqual({ status: 'synced', hasSnapshot: true, confirmedRevision: 2, persistedRevision: 2 });
  expect(storage.write).toHaveBeenCalledTimes(1);
  expect(deserializeFinancialSnapshot(storage.write.mock.calls[0][0])).toEqual(latest);
  await fresh.unmount();

  const fromDisk = await mount(storage);
  expect(storage.read).toHaveBeenCalledTimes(2);
  expect(fromDisk.result.current.state).toEqual(latest);
  expect(await send(fromDisk.result.current.execute, account)).toMatchObject([{ status: 'applied', state: { lastSequence: 3 } }]);
  expect(fromDisk.result.current.state.collections.accounts[2].id).toBe('account:3');
});

test('recupera revisão retida após falha de gravação e retrocesso do relógio', async () => {
  const storage = makeStorage();
  const old = await mount(storage);
  expect(await send(old.result.current.execute, account)).toMatchObject([{ status: 'applied' }]);
  const original = await storage.read();
  storage.write.mockRejectedValueOnce(new Error('Falha de gravação simulada'));
  expect(await send(old.result.current.execute, { type: 'create', kind: 'transaction', input: {
    type: 'income', amount: moneyFromCents(50), date: day, categoryId: 'cat:salary',
    source: { kind: 'account', id: 'account:1' },
  } })).toMatchObject([{ status: 'applied' }]);
  const retained = old.result.current.state;
  expect(await storage.read()).toBe(original);
  await old.unmount();

  const earlier = await mount(storage, undefined, () => new Date(2026, 10, 26, 12));
  expect(earlier.result.current.restoration.availability).toEqual({ status: 'ready' });
  expect(earlier.result.current.state).toEqual(retained);
  expect(earlier.result.current.persistence).toMatchObject({ status: 'failed', confirmedRevision: 2, persistedRevision: 1 });
  expect(storage.write).toHaveBeenCalledTimes(2);
  await act(() => { expect(earlier.result.current.retry()).toBe(true); });
  expect(earlier.result.current.persistence).toMatchObject({ status: 'synced', confirmedRevision: 2, persistedRevision: 2 });
  expect(storage.write).toHaveBeenCalledTimes(3);
  expect(await storage.read()).toBe(serializeFinancialSnapshot(retained));
  await earlier.unmount();

  const restored = await mount(storage, undefined, () => new Date(2026, 10, 26, 12));
  expect(restored.result.current.state).toEqual(retained);
  expect(storage.write).toHaveBeenCalledTimes(3);
});
