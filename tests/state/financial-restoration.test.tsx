import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { StrictMode, Suspense, use, useEffect, useLayoutEffect, type PropsWithChildren } from 'react';
import { Text } from 'react-native';

import { localDate, moneyFromCents } from '@/domain';
import { FINANCIAL_STORAGE_KEY, type FinancialStorage } from '@/persistence/financial-storage';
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
  ['{"schemaVersion":2}', { kind: 'snapshot', code: 'UNSUPPORTED_VERSION', field: 'schemaVersion' }],
  [JSON.stringify({ ...snapshot, lastSequence: 0 }), { kind: 'snapshot', code: 'INVALID_SEQUENCE', field: 'lastSequence' }],
  [JSON.stringify({ ...snapshot, accounts: [] }), { kind: 'domain', code: 'MISSING_REFERENCE', field: 'accountId' }],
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

test('usa o dia civil na conclusão da leitura, mesmo quando a data UTC é diferente', async () => {
  const reading = deferred<string | null>();
  const instant = new Date('2026-11-27T12:00:00.000Z');
  jest.spyOn(instant, 'getDate').mockReturnValue(26);
  const clock = jest.fn(() => instant);
  const write = jest.fn(async () => {});
  const { result } = await mount({ read: () => reading.promise, write }, clock);
  expect(clock).not.toHaveBeenCalled();
  await act(() => { reading.resolve(raw); });
  expect(clock).toHaveBeenCalledTimes(1);
  expect(result.current.availability).toEqual({
    status: 'failed', error: { kind: 'domain', code: 'GOAL_MOVEMENT_DATE_OUT_OF_RANGE', field: 'date' },
  });
  expect(write).not.toHaveBeenCalled();
});

test('classifica falha inesperada do relógio sem publicar registros', async () => {
  const write = jest.fn(async () => {});
  const { result } = await mount({ read: async () => raw, write }, () => new Date(NaN));
  expect(result.current.availability).toEqual({ status: 'failed', error: { kind: 'unexpected', code: 'RESTORE_FAILED' } });
  expect(result.current.state).toBe(initialFinancialState);
  expect(write).not.toHaveBeenCalled();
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
