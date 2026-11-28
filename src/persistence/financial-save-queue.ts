import type { FinancialState } from '@/state/financial-state';
import { serializeFinancialSnapshot } from './financial-snapshot';
import type { FinancialStorage } from './financial-storage';

type Revisions = Readonly<{ confirmedRevision: number; persistedRevision: number | null }>;
export type FinancialSaveStatus = Revisions & (
  | Readonly<{ status: 'synced'; hasSnapshot: boolean }>
  | Readonly<{ status: 'pending' }>
  | Readonly<{ status: 'failed'; code: 'WRITE_FAILED' }>
);

export class FinancialStorageInUseError extends Error {
  constructor() {
    super('O armazenamento financeiro já está em uso.');
    this.name = 'FinancialStorageInUseError';
  }
}

type Snapshot = Readonly<{ state: FinancialState; revision: number }>;
type Owner = object;

export type FinancialSaveRead =
  | Readonly<{ kind: 'missing' }>
  | Readonly<{ kind: 'stored'; content: string }>
  | Readonly<{ kind: 'retained'; state: FinancialState }>;

function createSaveQueue(storage: FinancialStorage) {
  let owner: Owner | undefined;
  let confirmedRevision = 0;
  let persistedRevision: number | null = null;
  let latest: Snapshot | undefined;
  let active: Promise<void> | undefined;
  let failure: { cause: unknown } | undefined;
  let status: FinancialSaveStatus = Object.freeze({ status: 'synced', hasSnapshot: false, confirmedRevision, persistedRevision });
  const listeners = new Set<() => void>();

  function notify() {
    const revisions = { confirmedRevision, persistedRevision };
    if (failure) status = Object.freeze({ ...revisions, status: 'failed', code: 'WRITE_FAILED' });
    else if (latest) status = Object.freeze({ ...revisions, status: 'pending' });
    else status = Object.freeze({ ...revisions, status: 'synced', hasSnapshot: persistedRevision !== null });
    for (const listener of listeners) listener();
  }

  async function drain() {
    while (latest && !failure) {
      const writing = latest;
      try {
        await storage.write(serializeFinancialSnapshot(writing.state));
      } catch (cause) {
        failure = { cause };
        notify();
        return;
      }
      persistedRevision = writing.revision;
      if (latest === writing) latest = undefined;
      notify();
    }
  }

  function start() {
    if (active || failure || !latest) return;
    active = Promise.resolve().then(drain).finally(() => {
      active = undefined;
      start();
    });
  }

  return {
    async read(requester: Owner): Promise<FinancialSaveRead> {
      if (owner && owner !== requester) throw new FinancialStorageInUseError();
      owner = requester;
      while (active) await active;
      if (owner !== requester) throw new FinancialStorageInUseError();
      // Uma falha deixa a última base confirmada recuperável no mesmo processo.
      if (latest) return { kind: 'retained', state: latest.state };

      const content = await storage.read();
      if (owner === requester) {
        const revision = content === null ? null : persistedRevision ?? confirmedRevision;
        if (revision !== persistedRevision) {
          persistedRevision = revision;
          notify();
        }
      }
      return content === null ? { kind: 'missing' } : { kind: 'stored', content };
    },
    release(requester: Owner) {
      if (owner === requester) owner = undefined;
    },
    enqueue(requester: Owner, state: FinancialState) {
      if (owner !== requester) return;
      latest = { state, revision: ++confirmedRevision };
      start();
      notify();
    },
    retry(requester: Owner): boolean {
      if (owner !== requester || !failure || !latest) return false;
      failure = undefined;
      start();
      notify();
      return true;
    },
    getStatus: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

const queues = new WeakMap<object, ReturnType<typeof createSaveQueue>>();

/** A identidade deve ser compartilhada por adaptadores que apontam ao mesmo backend e à mesma chave. */
export function getFinancialSaveQueue(storage: FinancialStorage, identity: object = storage) {
  let queue = queues.get(identity);
  if (!queue) {
    queue = createSaveQueue(storage);
    queues.set(identity, queue);
  }
  return queue;
}
