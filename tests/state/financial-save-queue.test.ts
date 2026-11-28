import { localDate, moneyFromCents, utcTimestamp } from '@/domain';
import { getFinancialSaveQueue } from '@/persistence/financial-save-queue';
import { deserializeFinancialSnapshot, serializeFinancialSnapshot } from '@/persistence/financial-snapshot';
import { prepareFinancialOperation, type FinancialCommand } from '@/state/financial-actions';
import { financialReducer } from '@/state/financial-reducer';
import { initialFinancialState, type FinancialState } from '@/state/financial-state';

jest.mock('@/persistence/financial-snapshot', () => {
  const actual = jest.requireActual<typeof import('@/persistence/financial-snapshot')>('@/persistence/financial-snapshot');
  return { ...actual, serializeFinancialSnapshot: jest.fn(actual.serializeFinancialSnapshot) };
});

const serializer = jest.mocked(serializeFinancialSnapshot);
const realSerializer = jest.requireActual<typeof import('@/persistence/financial-snapshot')>('@/persistence/financial-snapshot').serializeFinancialSnapshot;
afterEach(() => serializer.mockReset().mockImplementation(realSerializer));

const today = localDate('2026-11-27');
const time = { today, timestamp: utcTimestamp('2026-11-27T12:00:00Z', 'timestamp') };
const input = { name: 'Principal', openingBalance: moneyFromCents(1000), openingDate: today };

function apply(state: FinancialState, command: FinancialCommand): FinancialState {
  const result = prepareFinancialOperation(state, command, time);
  if (result.status === 'rejected') throw result.error;
  return financialReducer(state, result.action);
}

const created = apply(initialFinancialState, { type: 'create', kind: 'account', input });
const edited = apply(created, { type: 'update', kind: 'account', id: 'account:1', input: { ...input, name: 'Editada' } });
const deleted = apply(edited, { type: 'delete', kind: 'account', id: 'account:1' });

function controlledStorage() {
  let disk: string | null = null;
  const writes: { resolve: () => void; reject: (error: Error) => void }[] = [];
  return {
    writes,
    read: jest.fn(async () => disk),
    write: jest.fn((content: string) => new Promise<void>((resolve, reject) => {
      writes.push({
        resolve: () => { disk = content; resolve(); },
        reject,
      });
    })),
  };
}

test('grava A e depois C, mesmo quando edição e exclusão preservam o contador de IDs', async () => {
  const storage = controlledStorage();
  const queue = getFinancialSaveQueue(storage);
  const owner = {};
  expect(await queue.read(owner)).toEqual({ kind: 'missing' });
  expect(queue.getStatus()).toEqual({ status: 'synced', hasSnapshot: false, confirmedRevision: 0, persistedRevision: null });
  queue.enqueue(owner, created);
  await Promise.resolve();
  queue.enqueue(owner, edited);
  queue.enqueue(owner, deleted);

  expect(storage.write).toHaveBeenCalledTimes(1);
  expect(queue.getStatus()).toEqual({ status: 'pending', confirmedRevision: 3, persistedRevision: null });
  storage.writes[0].resolve();
  await Promise.resolve();
  expect(storage.write).toHaveBeenCalledTimes(2);
  expect(queue.getStatus()).toEqual({ status: 'pending', confirmedRevision: 3, persistedRevision: 1 });
  expect(storage.write.mock.calls.map(([content]) => deserializeFinancialSnapshot(content, today))).toEqual([created, deleted]);
  storage.writes[1].resolve();
  expect(await queue.read(owner)).toEqual({ kind: 'stored', content: realSerializer(deleted) });
  expect(queue.getStatus()).toEqual({ status: 'synced', hasSnapshot: true, confirmedRevision: 3, persistedRevision: 3 });
});

test('retém a primeira revisão que falhou e recupera apenas o snapshot confirmado mais recente', async () => {
  const storage = controlledStorage();
  const queue = getFinancialSaveQueue(storage);
  const owner = {};
  await queue.read(owner);
  queue.enqueue(owner, created);
  await Promise.resolve();
  storage.writes[0].reject(new Error('Falha'));
  expect(await queue.read(owner)).toEqual({ kind: 'retained', state: created });
  expect(queue.getStatus()).toEqual({ status: 'failed', code: 'WRITE_FAILED', confirmedRevision: 1, persistedRevision: null });
  queue.enqueue(owner, edited);
  expect(storage.write).toHaveBeenCalledTimes(1);
  expect(queue.retry(owner)).toBe(true);
  expect(queue.retry(owner)).toBe(false);
  await Promise.resolve();
  expect(deserializeFinancialSnapshot(storage.write.mock.calls[1][0], today)).toEqual(edited);
  storage.writes[1].reject(new Error('Falha outra vez'));
  await queue.read(owner);
  expect(queue.getStatus()).toEqual({ status: 'failed', code: 'WRITE_FAILED', confirmedRevision: 2, persistedRevision: null });
  expect(queue.retry(owner)).toBe(true);
  await Promise.resolve();
  queue.enqueue(owner, deleted);
  storage.writes[2].resolve();
  await Promise.resolve();
  expect(deserializeFinancialSnapshot(storage.write.mock.calls[3][0], today)).toEqual(deleted);
  storage.writes[3].resolve();
  await queue.read(owner);
  expect(queue.getStatus()).toEqual({ status: 'synced', hasSnapshot: true, confirmedRevision: 3, persistedRevision: 3 });
});

test('prorroga a leitura na remontagem até as escritas anteriores terminarem', async () => {
  const storage = controlledStorage();
  const identity = {};
  const queue = getFinancialSaveQueue(storage, identity);
  const old = {};
  const fresh = {};
  await queue.read(old);
  queue.enqueue(old, created);
  await Promise.resolve();
  queue.enqueue(old, edited);
  await expect(queue.read(fresh)).rejects.toMatchObject({ name: 'FinancialStorageInUseError' });
  queue.release(old);
  const remount = getFinancialSaveQueue({ ...storage }, identity);
  const pending = remount.read(fresh);
  await Promise.resolve();
  expect(storage.read).toHaveBeenCalledTimes(1);
  storage.writes[0].resolve();
  await Promise.resolve();
  expect(storage.write).toHaveBeenCalledTimes(2);
  expect(storage.read).toHaveBeenCalledTimes(1);
  storage.writes[1].resolve();
  expect(await pending).toEqual({ kind: 'stored', content: realSerializer(edited) });
  expect(storage.read).toHaveBeenCalledTimes(2);
});

test('preserva a última revisão persistida após falha e entrega a base recuperável na remontagem', async () => {
  const storage = controlledStorage();
  const queue = getFinancialSaveQueue(storage);
  const old = {};
  const fresh = {};
  await queue.read(old);
  queue.enqueue(old, created);
  await Promise.resolve();
  storage.writes[0].resolve();
  await queue.read(old);
  queue.enqueue(old, edited);
  await Promise.resolve();
  queue.release(old);
  const pending = queue.read(fresh);
  storage.writes[1].reject(new Error('Falha após sucesso'));
  expect(await pending).toEqual({ kind: 'retained', state: edited });
  expect(storage.read).toHaveBeenCalledTimes(2);
  expect(queue.getStatus()).toEqual({ status: 'failed', code: 'WRITE_FAILED', confirmedRevision: 2, persistedRevision: 1 });
  expect(queue.retry(old)).toBe(false);
  expect(queue.retry(fresh)).toBe(true);
  await Promise.resolve();
  storage.writes[2].resolve();
  await queue.read(fresh);
  expect(queue.getStatus()).toMatchObject({ status: 'synced', persistedRevision: 2 });
});

test('mantém backends independentes e encerra notificações após remover a inscrição', async () => {
  const first = controlledStorage();
  const second = controlledStorage();
  const a = getFinancialSaveQueue(first);
  const b = getFinancialSaveQueue(second);
  const owner = {};
  await a.read(owner);
  const listener = jest.fn();
  const unsubscribe = a.subscribe(listener);
  a.enqueue(owner, created);
  unsubscribe();
  expect(await b.read(owner)).toEqual({ kind: 'missing' });
  b.enqueue(owner, edited);
  expect(first.write).toHaveBeenCalledTimes(1);
  expect(second.write).toHaveBeenCalledTimes(0);
  await Promise.resolve();
  expect(second.write).toHaveBeenCalledTimes(1);
  first.writes[0].resolve();
  second.writes[0].resolve();
  await Promise.all([a.read(owner), b.read(owner)]);
  expect(listener).toHaveBeenCalledTimes(1);
});

test('recupera a revisão retida sem serializar e preserva a revisão do disco durante a falha', async () => {
  const storage = controlledStorage();
  const queue = getFinancialSaveQueue(storage);
  const old = {};
  const fresh = {};
  await queue.read(old);
  queue.enqueue(old, created);
  await Promise.resolve();
  storage.writes[0].resolve();
  await queue.read(old);
  serializer.mockImplementation(() => { throw new RangeError('Falha controlada'); });
  queue.enqueue(old, edited);
  queue.release(old);

  expect(await queue.read(fresh)).toEqual({ kind: 'retained', state: edited });
  expect(serializer).toHaveBeenCalledTimes(2);
  expect(storage.write).toHaveBeenCalledTimes(1);
  const failure = { status: 'failed', code: 'WRITE_FAILED', confirmedRevision: 2, persistedRevision: 1 };
  expect(queue.getStatus()).toEqual(failure);
  expect(queue.retry(fresh)).toBe(true);
  expect(await queue.read(fresh)).toEqual({ kind: 'retained', state: edited });
  expect(serializer).toHaveBeenCalledTimes(3);
  expect(storage.write).toHaveBeenCalledTimes(1);
  expect(queue.getStatus()).toEqual(failure);

  serializer.mockImplementation(realSerializer);
  expect(queue.retry(fresh)).toBe(true);
  await Promise.resolve();
  expect(storage.write).toHaveBeenLastCalledWith(realSerializer(edited));
  storage.writes[1].resolve();
  expect(await queue.read(fresh)).toEqual({ kind: 'stored', content: realSerializer(edited) });
  expect(queue.getStatus()).toEqual({ status: 'synced', hasSnapshot: true, confirmedRevision: 2, persistedRevision: 2 });
});
