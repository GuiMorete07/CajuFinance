import AsyncStorage from '@react-native-async-storage/async-storage';

import { createLocalAuth, sessionKey, type PasswordAlgorithm } from '@/auth/local-auth';
import { createLegacyImport } from '@/persistence/legacy-import';
import { getUserFinancialStorage, createFinancialStorage } from '@/persistence/financial-storage';
import { getFinancialSaveQueue } from '@/persistence/financial-save-queue';
import { initialFinancialState } from '@/state/financial-state';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

beforeEach(async () => { await AsyncStorage.clear(); });

function services() {
  const entries = new Map<string, string>();
  let random = 0;
  const derive = jest.fn(async (password: string, salt: string, _algorithm: PasswordAlgorithm) =>
    (password === 'Senha correta!' ? 'a' : password === 'Senha nova!' ? 'b' : 'c').repeat(32) + salt);
  const read = jest.fn(async (key: string) => entries.get(key) ?? null);
  const write = jest.fn(async (key: string, value: string) => { entries.set(key, value); });
  const generate = jest.fn(async (bytes: 16 | 32) =>
    Array.from({ length: bytes / 16 }, () => (++random).toString(16).padStart(32, '0')).join(''));
  const auth = createLocalAuth({
    read,
    write,
    remove: async (key) => { entries.delete(key); },
  }, generate, derive);
  return { auth, entries, derive, read, write, generate };
}

test('deriva uma vez no cadastro e no login, e restaura a sessão sem derivar senha', async () => {
  const { auth, derive, read, write, generate } = services();
  await auth.register('Ana Lima', 'ana@example.com', 'Senha correta!', 'Senha correta!');
  expect(generate.mock.calls).toEqual([[32]]);
  expect(derive.mock.calls.map(([, , algorithm]) => algorithm)).toEqual(['argon2id-v1']);
  expect(read).not.toHaveBeenCalled();
  expect(write).toHaveBeenCalledTimes(1);
  derive.mockClear(); read.mockClear(); write.mockClear();

  const user = await auth.login('ana@example.com', 'Senha correta!');
  expect(derive.mock.calls.map(([, , algorithm]) => algorithm)).toEqual(['argon2id-v1']);
  expect(read.mock.calls).toEqual([[`cajufinance.account.${user.id}`]]);
  expect(write.mock.calls).toEqual([[sessionKey, user.id]]);
  derive.mockClear(); read.mockClear(); write.mockClear();

  await expect(auth.restore()).resolves.toEqual(user);
  expect(derive).not.toHaveBeenCalled();
  expect(read.mock.calls).toEqual([[sessionKey], [`cajufinance.account.${user.id}`]]);
  expect(write).not.toHaveBeenCalled();
});

test('mantém credenciais scrypt válidas e usa Argon2id ao trocar a senha', async () => {
  const { auth, entries, derive } = services();
  await auth.register('Ana Lima', 'ana@example.com', 'Senha correta!', 'Senha correta!');
  const key = [...entries.keys()][0];
  const { salt, hash } = JSON.parse(entries.get(key)!);
  const legacy = JSON.stringify({ salt, hash });
  entries.set(key, legacy);
  derive.mockClear();
  const user = await auth.login('ana@example.com', 'Senha correta!');
  expect(derive.mock.calls.map(([, , algorithm]) => algorithm)).toEqual(['scrypt-v1']);
  expect(entries.get(key)).toBe(legacy);
  derive.mockClear();

  await auth.changePassword('Senha correta!', 'Senha nova!', 'Senha nova!');
  expect(derive.mock.calls.map(([, , algorithm]) => algorithm)).toEqual(['scrypt-v1', 'argon2id-v1']);
  expect(JSON.parse(entries.get(key)!)).toMatchObject({ algorithm: 'argon2id-v1' });
  expect(JSON.parse(entries.get(key)!).salt).not.toBe(salt);
  await expect(auth.restore()).resolves.toEqual(user);
});

test('conclui o login legado antes da migração e só troca o verificador ainda correspondente', async () => {
  const { auth, entries, derive } = services();
  await auth.register('Ana Lima', 'ana@example.com', 'Senha correta!', 'Senha correta!');
  const key = [...entries.keys()][0];
  const { salt, hash } = JSON.parse(entries.get(key)!);
  const legacy = JSON.stringify({ salt, hash });
  entries.set(key, legacy);
  derive.mockClear();
  const schedule = jest.fn<void, [(isActive: () => boolean) => Promise<void>]>();
  const profile = await auth.login('ana@example.com', 'Senha correta!', schedule);
  expect(entries.get(sessionKey)).toBe(profile.id);
  expect(entries.get(key)).toBe(legacy);
  expect(derive.mock.calls.map(([, , algorithm]) => algorithm)).toEqual(['scrypt-v1']);

  const upgrade = schedule.mock.calls[0][0];
  await upgrade(() => false);
  expect(entries.get(key)).toBe(legacy);
  await upgrade(() => true);
  expect(JSON.parse(entries.get(key)!)).toMatchObject({ algorithm: 'argon2id-v1' });

  await auth.changePassword('Senha correta!', 'Senha nova!', 'Senha nova!');
  const changed = entries.get(key);
  await upgrade(() => true);
  expect(entries.get(key)).toBe(changed);
});

test('valida credenciais, restaura a sessão e mantém sessões de diferentes contas separadas', async () => {
  const { auth, entries, derive } = services();
  await expect(auth.register('Ana Lima', 'ana@example.com', 'Senha correta!', 'diferente')).rejects.toThrow('iguais');
  await auth.register('  Ana   Lima  ', ' ANA@example.com ', 'Senha correta!', 'Senha correta!');
  await auth.register('Bia Lima', 'bia@example.com', 'Senha correta!', 'Senha correta!');
  await expect(auth.register('Outra Ana', 'ANA@example.com', 'Senha correta!', 'Senha correta!')).rejects.toThrow('Já existe');
  expect(derive.mock.calls[0][1]).not.toBe(derive.mock.calls[1][1]);
  expect([...entries.values()].join(' ')).not.toContain('Senha correta!');
  await expect(auth.login('ana@example.com', 'incorreta')).rejects.toThrow('E-mail ou senha inválidos');
  await expect(auth.restore()).resolves.toBeUndefined();
  const ana = await auth.login('Ana@example.com', 'Senha correta!');
  expect(entries.get(sessionKey)).toBe(ana.id);
  await expect(auth.restore()).resolves.toEqual({ ...ana, name: 'Ana Lima', email: 'ana@example.com' });
  await auth.logout();
  await expect(auth.restore()).resolves.toBeUndefined();
  const bia = await auth.login('bia@example.com', 'Senha correta!');
  expect(bia.id).not.toBe(ana.id);
  await expect(auth.restore()).resolves.toEqual(bia);
});

test('troca e-mail e senha preservando o identificador e exige a senha anterior', async () => {
  const { auth } = services();
  await auth.register('Ana Lima', 'ana@example.com', 'Senha correta!', 'Senha correta!');
  const profile = await auth.login('ana@example.com', 'Senha correta!');
  const updated = await auth.updateProfile('Ana Silva', 'nova@example.com');
  expect(updated).toEqual({ id: profile.id, name: 'Ana Silva', email: 'nova@example.com' });
  await expect(auth.changePassword('errada', 'Senha nova!', 'Senha nova!')).rejects.toThrow('senha atual');
  await auth.changePassword('Senha correta!', 'Senha nova!', 'Senha nova!');
  await auth.logout();
  await expect(auth.login('ana@example.com', 'Senha nova!')).rejects.toThrow('E-mail ou senha inválidos');
  await expect(auth.login('nova@example.com', 'Senha correta!')).rejects.toThrow('E-mail ou senha inválidos');
  await expect(auth.login('nova@example.com', 'Senha nova!')).resolves.toEqual(updated);
});

test('encerra a sessão com verificador inválido sem impedir o acesso de outra conta', async () => {
  const { auth, entries } = services();
  await auth.register('Ana Lima', 'ana@example.com', 'Senha correta!', 'Senha correta!');
  await auth.register('Bia Lima', 'bia@example.com', 'Senha correta!', 'Senha correta!');
  const first = await auth.login('ana@example.com', 'Senha correta!');
  const key = `cajufinance.account.${first.id}`;
  entries.set(key, '{');
  await expect(auth.restore()).resolves.toBeUndefined();
  expect(entries.has(sessionKey)).toBe(false);
  expect(entries.get(key)).toBe('{');
  await expect(auth.login('ana@example.com', 'Senha correta!')).rejects.toThrow('E-mail ou senha inválidos');
  await expect(auth.login('bia@example.com', 'Senha correta!')).resolves.toMatchObject({ email: 'bia@example.com' });
});

const base = JSON.stringify({
  schemaVersion: 1, lastSequence: 1,
  accounts: [{ id: 'account:1', name: 'Conta de teste', openingDate: '2024-01-01', openingBalance: 1200,
    createdAt: '2024-01-01T12:00:00.000Z', updatedAt: '2024-01-01T12:00:00.000Z' }],
  cards: [], transactions: [], goals: [], budgets: [], goalMovements: [],
});

test('exige confirmação em conta vazia e permite uma única importação preservando a fonte', async () => {
  const original = createFinancialStorage();
  await original.write(base);
  const migration = createLegacyImport(original, getUserFinancialStorage, AsyncStorage);
  await expect(migration.status('ana')).resolves.toBe('available');
  await expect(getUserFinancialStorage('ana').read()).resolves.toBeNull();
  await getUserFinancialStorage('bia').write('dados próprios');
  await expect(migration.status('bia')).resolves.toBe('unavailable');
  await expect(migration.importTo('bia')).rejects.toThrow('já tem registros');
  await migration.importTo('ana');
  await migration.importTo('ana');
  await expect(migration.importTo('outra')).rejects.toThrow('outra conta');
  await expect(getUserFinancialStorage('ana').read()).resolves.toBe(base);
  await expect(getUserFinancialStorage('bia').read()).resolves.toBe('dados próprios');
  await expect(getUserFinancialStorage('outra').read()).resolves.toBeNull();
  await expect(original.read()).resolves.toBe(base);
});

test('retoma cópia parcial para a mesma conta após falha no registro de conclusão', async () => {
  const original = createFinancialStorage();
  await original.write(base);
  const setItem = jest.fn(AsyncStorage.setItem)
    .mockImplementationOnce(AsyncStorage.setItem)
    .mockRejectedValueOnce(new Error('Interrupção simulada'));
  const migration = createLegacyImport(original, getUserFinancialStorage, { getItem: AsyncStorage.getItem, setItem });
  await expect(migration.importTo('ana')).rejects.toThrow('Interrupção simulada');
  await expect(getUserFinancialStorage('ana').read()).resolves.toBe(base);
  await expect(migration.status('ana')).resolves.toBe('pending');
  await expect(migration.status('bia')).resolves.toBe('unavailable');
  await migration.importTo('ana');
  await expect(migration.status('ana')).resolves.toBe('unavailable');
});

test('preserva revisões em memória quando o destino ainda não tem snapshot gravado', async () => {
  const original = createFinancialStorage();
  await original.write(base);
  const destination = getUserFinancialStorage('destino-em-recuperacao');
  const queue = getFinancialSaveQueue(destination);
  const owner = {};
  await expect(queue.read(owner)).resolves.toEqual({ kind: 'missing' });
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Falha de gravação simulada'));
  queue.enqueue(owner, initialFinancialState);
  queue.release(owner);

  const migration = createLegacyImport(original, getUserFinancialStorage, AsyncStorage);
  await expect(migration.status('destino-em-recuperacao')).resolves.toBe('unavailable');
  await expect(migration.importTo('destino-em-recuperacao')).rejects.toThrow('já tem registros');
  await expect(destination.read()).resolves.toBeNull();
  await expect(original.read()).resolves.toBe(base);

  const newOwner = {};
  try {
    await expect(queue.read(newOwner)).resolves.toEqual({ kind: 'retained', state: initialFinancialState });
  } finally {
    queue.release(newOwner);
  }
});
