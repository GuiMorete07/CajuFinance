import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createFinancialStorage, FinancialStorageError, FINANCIAL_STORAGE_KEY, getUserFinancialStorage,
} from '@/persistence/financial-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const storage = createFinancialStorage();
const content = '{"schemaVersion":1}';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

test('distingue uma chave ausente de um conteúdo bruto presente', async () => {
  expect(FINANCIAL_STORAGE_KEY).toBe('@cajufinance/financial-state');
  await expect(storage.read()).resolves.toBeNull();
  // O mock oficial também converte string vazia em null. Simula a tupla nativa.
  jest.mocked(AsyncStorage.multiGet).mockResolvedValueOnce([[FINANCIAL_STORAGE_KEY, '']]);
  await expect(storage.read()).resolves.toBe('');
  expect(AsyncStorage.multiGet).toHaveBeenCalledWith([FINANCIAL_STORAGE_KEY]);
});

test('grava e lê os dados brutos na chave financeira', async () => {
  await storage.write(content);
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(FINANCIAL_STORAGE_KEY, content);
  await expect(storage.read()).resolves.toBe(content);
});

test('isola cada conta local e conserva a base sem titular', async () => {
  const first = getUserFinancialStorage('user-1');
  const second = getUserFinancialStorage('user-2');
  await storage.write('base anterior');
  await first.write('dados da primeira conta');
  await expect(second.read()).resolves.toBeNull();
  await second.write('dados da segunda conta');
  await expect(first.read()).resolves.toBe('dados da primeira conta');
  await expect(second.read()).resolves.toBe('dados da segunda conta');
  await expect(storage.read()).resolves.toBe('base anterior');
  expect(getUserFinancialStorage('user-1')).toBe(first);
});

test('propaga falha de leitura com causa e preserva o conteúdo preexistente', async () => {
  const cause = new Error('Falha simulada');
  await storage.write(content);
  jest.mocked(AsyncStorage.multiGet).mockRejectedValueOnce(cause);
  await expect(storage.read()).rejects.toMatchObject({ name: 'FinancialStorageError', code: 'READ_FAILED', cause });
  await expect(storage.read()).resolves.toBe(content);
});

test('propaga falha de escrita no adaptador nativo sem substituir os dados do mock', async () => {
  const cause = new Error('Falha simulada');
  await storage.write(content);
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(cause);
  await expect(storage.write('dados novos')).rejects.toMatchObject({ code: 'WRITE_FAILED', cause });
  await expect(storage.read()).resolves.toBe(content);
});

test('propaga falha de escrita e permite injetar um armazenamento controlado', async () => {
  const cause = new Error('Falha simulada');
  const stored = new Map([[FINANCIAL_STORAGE_KEY, content]]);
  const backend = {
    getItem: async (key: string) => stored.get(key) ?? null,
    setItem: jest.fn(async () => { throw cause; }),
  };
  const injected = createFinancialStorage(backend);
  const pending = injected.write('dados novos');
  await expect(pending).rejects.toBeInstanceOf(FinancialStorageError);
  await expect(pending).rejects.toMatchObject({ code: 'WRITE_FAILED', cause });
  expect(backend.setItem).toHaveBeenCalledWith(FINANCIAL_STORAGE_KEY, 'dados novos');
  await expect(injected.read()).resolves.toBe(content);
});
