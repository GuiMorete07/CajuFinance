import AsyncStorage from '@react-native-async-storage/async-storage';

import { civilDate } from '@/domain';
import { deserializeFinancialSnapshot } from './financial-snapshot';
import { getFinancialSaveQueue, type FinancialSaveRead } from './financial-save-queue';
import { createFinancialStorage, getUserFinancialStorage, type FinancialStorage } from './financial-storage';

const journalKey = '@cajufinance/legacy-import/v1';
type Journal = { owner: string; status: 'pending' | 'complete' };

export function createLegacyImport(legacy: FinancialStorage, destination: (id: string) => FinancialStorage,
  journalStore: Pick<typeof AsyncStorage, 'getItem' | 'setItem'>) {
  let pending: Promise<unknown> = Promise.resolve();

  async function withDestination<Result>(id: string,
    operation: (storage: FinancialStorage, current: FinancialSaveRead) => Promise<Result>,
  ) {
    const storage = destination(id);
    const queue = getFinancialSaveQueue(storage);
    const owner = {};
    try {
      return await operation(storage, await queue.read(owner));
    } finally {
      queue.release(owner);
    }
  }

  async function readJournal(): Promise<Journal | undefined> {
    const raw = await journalStore.getItem(journalKey);
    if (raw === null) return undefined;
    const entry: unknown = JSON.parse(raw);
    if (!entry || typeof entry !== 'object' || !('owner' in entry) || !('status' in entry)
      || typeof entry.owner !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(entry.owner)
      || (entry.status !== 'pending' && entry.status !== 'complete')) throw new Error('Registro de importação inválido.');
    return { owner: entry.owner, status: entry.status };
  }

  async function status(id: string) {
    const journal = await readJournal();
    if (journal) return journal.owner === id && journal.status === 'pending' ? 'pending' : 'unavailable';
    const original = await legacy.read();
    if (original === null) return 'unavailable';
    return withDestination(id, async (_, current) => current.kind === 'missing' ? 'available' : 'unavailable');
  }

  function importTo(id: string) {
    const next = pending.then(async () => {
      const journal = await readJournal();
      if (journal && journal.owner !== id) throw new Error('Os registros anteriores já foram reservados para outra conta.');
      if (journal?.status === 'complete') return;
      const original = await legacy.read();
      if (original === null) throw new Error('Base anterior indisponível.');
      deserializeFinancialSnapshot(original, civilDate(new Date()));
      await withDestination(id, async (storage, current) => {
        if (current.kind === 'retained' || (current.kind === 'stored' && (!journal || current.content !== original))) {
          throw new Error('A conta de destino já tem registros.');
        }
        if (!journal) await journalStore.setItem(journalKey, JSON.stringify({ owner: id, status: 'pending' }));
        if (current.kind === 'missing') await storage.write(original);
        await journalStore.setItem(journalKey, JSON.stringify({ owner: id, status: 'complete' }));
      });
    });
    pending = next.catch(() => undefined);
    return next;
  }

  return { status, importTo };
}

export const legacyImport = createLegacyImport(createFinancialStorage(), getUserFinancialStorage, {
  async getItem(key) {
    const [entry] = await AsyncStorage.multiGet([key]);
    return entry?.[1] ?? null;
  },
  setItem: (key, value) => AsyncStorage.setItem(key, value),
});
