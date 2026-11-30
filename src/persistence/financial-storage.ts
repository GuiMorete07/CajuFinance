import AsyncStorage from '@react-native-async-storage/async-storage';

export const FINANCIAL_STORAGE_KEY = '@cajufinance/financial-state';

export type FinancialStorage = Readonly<{
  read(): Promise<string | null>;
  write(content: string): Promise<void>;
}>;

type StorageBackend = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

const nativeBackend: StorageBackend = {
  async getItem(key) {
    // O getItem nativo da v2.2.0 converte a string vazia em null.
    const [entry] = await AsyncStorage.multiGet([key]);
    return entry?.[1] ?? null;
  },
  setItem: (key, value) => AsyncStorage.setItem(key, value),
};

export class FinancialStorageError extends Error {
  constructor(readonly code: 'READ_FAILED' | 'WRITE_FAILED', cause: unknown) {
    super(code === 'READ_FAILED'
      ? 'Não foi possível ler os dados financeiros locais.'
      : 'Não foi possível gravar os dados financeiros locais.', { cause });
    this.name = 'FinancialStorageError';
  }
}

export function createFinancialStorage(backend: StorageBackend = nativeBackend): FinancialStorage {
  return createStorageAtKey(FINANCIAL_STORAGE_KEY, backend);
}

const userStorage = new Map<string, FinancialStorage>();

export function getUserFinancialStorage(userId: string): FinancialStorage {
  if (!/^[a-zA-Z0-9_-]+$/.test(userId)) throw new Error('Identificador da conta local inválido.');

  const existing = userStorage.get(userId);
  if (existing) return existing;
  const storage = createStorageAtKey(`${FINANCIAL_STORAGE_KEY}/users/${userId}`, nativeBackend);
  userStorage.set(userId, storage);
  return storage;
}

function createStorageAtKey(key: string, backend: StorageBackend): FinancialStorage {
  return {
    async read() {
      try {
        return await backend.getItem(key);
      } catch (error) {
        throw new FinancialStorageError('READ_FAILED', error);
      }
    },
    async write(content) {
      try {
        await backend.setItem(key, content);
      } catch (error) {
        throw new FinancialStorageError('WRITE_FAILED', error);
      }
    },
  };
}
