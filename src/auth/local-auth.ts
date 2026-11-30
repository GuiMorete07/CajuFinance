import AsyncStorage from '@react-native-async-storage/async-storage';

export type LocalProfile = Readonly<{ id: string; name: string; email: string }>;
export type PasswordAlgorithm = 'scrypt-v1' | 'argon2id-v1';
const currentAlgorithm: PasswordAlgorithm = 'argon2id-v1';
type Credential = Readonly<{ algorithm: PasswordAlgorithm; salt: string; hash: string }>;
type Vault = {
  read(key: string): Promise<string | null>;
  write(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

export const sessionKey = 'cajufinance.session.v1';
const profileKey = '@cajufinance/local-profiles/v1';
const credentialKey = (id: string) => `cajufinance.account.${id}`;
const idPattern = /^[0-9a-f]{32}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const invalidCredentials = 'E-mail ou senha inválidos.';
const localProfiles = {
  async getItem(key: string) {
    const [entry] = await AsyncStorage.multiGet([key]);
    return entry?.[1] ?? null;
  },
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
};

export class AuthError extends Error {}

export function normalizeProfile(name: string, email: string) {
  name = name.trim().replace(/\s+/g, ' ');
  email = email.trim().toLowerCase();
  if (!name || name.length > 100) throw new AuthError('Informe um nome com até 100 caracteres.');
  if (email.length > 254 || !emailPattern.test(email)) throw new AuthError('Informe um e-mail válido.');
  return { name, email };
}

function checkPassword(password: string, confirmation: string) {
  if (password.length < 8 || password.length > 128 || !password.trim()) {
    throw new AuthError('Use uma senha de 8 a 128 caracteres.');
  }
  if (password !== confirmation) throw new AuthError('As senhas devem ser iguais.');
}

function isProfile(value: unknown): value is LocalProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<LocalProfile>;
  return typeof profile.id === 'string' && idPattern.test(profile.id)
    && typeof profile.name === 'string' && profile.name.length > 0 && profile.name.length <= 100
    && typeof profile.email === 'string' && profile.email.length <= 254
    && profile.email === profile.email.toLowerCase() && emailPattern.test(profile.email);
}

function parseCredential(value: string | null): Credential | undefined {
  if (value === null) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return undefined;
  }
  if (!parsed || typeof parsed !== 'object' || !('salt' in parsed) || !('hash' in parsed)
    || typeof parsed.salt !== 'string' || !/^[0-9a-f]{32}$/.test(parsed.salt)
    || typeof parsed.hash !== 'string' || !/^[0-9a-f]{64}$/.test(parsed.hash)) {
    return undefined;
  }
  const algorithm = 'algorithm' in parsed ? parsed.algorithm : 'scrypt-v1';
  if (algorithm !== 'scrypt-v1' && algorithm !== 'argon2id-v1') return undefined;
  return { algorithm, salt: parsed.salt, hash: parsed.hash };
}

function equalHash(first: string, second: string) {
  let difference = 0;
  for (let index = 0; index < 64; index++) difference |= first.charCodeAt(index) ^ second.charCodeAt(index);
  return difference === 0;
}

export function createLocalAuth(vault: Vault, randomHex: (bytes: 16 | 32) => Promise<string>,
  derive: (password: string, salt: string, algorithm: PasswordAlgorithm) => Promise<string>,
  onTiming?: (stage: string, milliseconds?: number) => void) {
  async function timed<Result>(stage: string, operation: () => Promise<Result>): Promise<Result> {
    if (!onTiming) return operation();
    const start = performance.now();
    onTiming(stage);
    try {
      return await operation();
    } finally {
      onTiming(stage, performance.now() - start);
    }
  }

  // Operações de leitura e escrita compartilham a fila para evitar cadastros duplicados.
  let pending: Promise<unknown> = Promise.resolve();
  function run<Result>(stage: string, operation: () => Promise<Result>): Promise<Result> {
    const queued = onTiming ? performance.now() : 0;
    const next = pending.then(() => {
      onTiming?.(`fila:${stage}`, performance.now() - queued);
      return timed(stage, operation);
    });
    pending = next.catch(() => undefined);
    return next;
  }

  async function readProfiles(): Promise<LocalProfile[]> {
    const raw = await timed('perfil:leitura', () => localProfiles.getItem(profileKey));
    const value: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(value) || !value.every(isProfile)
      || new Set(value.map(({ id }) => id)).size !== value.length
      || new Set(value.map(({ email }) => email)).size !== value.length) {
      throw new Error('Cadastro local inválido.');
    }
    return value;
  }

  function readCredential(id: string) {
    return timed('securestore:leitura-verificador', async () => parseCredential(await vault.read(credentialKey(id))));
  }

  async function deriveHash(password: string, salt: string, algorithm: PasswordAlgorithm) {
    return timed(`derivacao:${algorithm}`, () => derive(password, salt, algorithm));
  }

  async function savePassword(id: string, password: string, salt: string) {
    const hash = await deriveHash(password, salt, currentAlgorithm);
    await timed('securestore:gravação-verificador', () =>
      vault.write(credentialKey(id), JSON.stringify({ algorithm: currentAlgorithm, salt, hash })));
  }

  async function verify(profile: LocalProfile | undefined, password: string) {
    // Também deriva um verificador quando o e-mail ou o registro é desconhecido.
    const credential = profile ? await readCredential(profile.id) : undefined;
    const hash = await deriveHash(password, credential?.salt ?? '0'.repeat(32), credential?.algorithm ?? currentAlgorithm);
    return credential !== undefined && equalHash(hash, credential.hash) ? credential : undefined;
  }

  function upgradeLegacyPassword(profile: LocalProfile, password: string, verified: Credential) {
    return async (isActive: () => boolean) => {
      if (!isActive()) return;
      const salt = await timed('migração:aleatoriedade', () => randomHex(16));
      if (!isActive()) return;
      const hash = await deriveHash(password, salt, currentAlgorithm);
      if (!isActive()) return;
      await run('migração:gravação', async () => {
        if (!isActive()) return;
        const current = await readCredential(profile.id);
        if (!isActive() || current?.algorithm !== verified.algorithm || current.salt !== verified.salt || current.hash !== verified.hash) return;
        await timed('securestore:gravação-verificador', () =>
          vault.write(credentialKey(profile.id), JSON.stringify({ algorithm: currentAlgorithm, salt, hash })));
      });
    };
  }

  async function activeProfile(profiles: Promise<LocalProfile[]> = readProfiles()) {
    const [list, id] = await Promise.all([profiles, timed('securestore:leitura-sessão', () => vault.read(sessionKey))]);
    const profile = list.find((item) => item.id === id);
    if (id && !profile) await vault.remove(sessionKey);
    return profile;
  }

  return {
    restore: () => run('restauração', async () => {
      const profile = await activeProfile();
      if (profile && !(await readCredential(profile.id))) {
        await vault.remove(sessionKey);
        return undefined;
      }
      return profile;
    }),
    register: (name: string, email: string, password: string, confirmation: string) => run('cadastro', async () => {
      const details = normalizeProfile(name, email);
      checkPassword(password, confirmation);
      const list = await readProfiles();
      if (list.some((profile) => profile.email === details.email)) throw new AuthError('Já existe uma conta com este e-mail.');
      const entropy = await timed('aleatoriedade', () => randomHex(32));
      const id = entropy.slice(0, 32);
      const salt = entropy.slice(32);
      if (list.some((profile) => profile.id === id)) throw new Error('Identificador local repetido.');
      const profile = { id, ...details };
      await savePassword(id, password, salt);
      await timed('perfil:gravação', () => localProfiles.setItem(profileKey, JSON.stringify([...list, profile])));
    }),
    login: (email: string, password: string, onLegacy?: (upgrade: (isActive: () => boolean) => Promise<void>) => void) => run('login', async () => {
      email = email.trim().toLowerCase();
      if (!emailPattern.test(email) || email.length > 254 || !password || password.length > 128) {
        throw new AuthError(invalidCredentials);
      }
      const profile = (await readProfiles()).find((item) => item.email === email);
      const verified = await verify(profile, password);
      if (!verified || !profile) throw new AuthError(invalidCredentials);
      await timed('securestore:gravação-sessão', () => vault.write(sessionKey, profile.id));
      if (verified.algorithm === 'scrypt-v1') onLegacy?.(upgradeLegacyPassword(profile, password, verified));
      return profile;
    }),
    updateProfile: (name: string, email: string) => run('edição-perfil', async () => {
      const details = normalizeProfile(name, email);
      const profiles = readProfiles();
      const current = await activeProfile(profiles);
      if (!current) throw new AuthError('Entre na sua conta novamente.');
      const list = await profiles;
      if (list.some((profile) => profile.email === details.email && profile.id !== current.id)) {
        throw new AuthError('Já existe uma conta com este e-mail.');
      }
      const updated = { ...current, ...details };
      await localProfiles.setItem(profileKey, JSON.stringify(list.map((profile) => profile.id === current.id ? updated : profile)));
      return updated;
    }),
    changePassword: (current: string, password: string, confirmation: string) => run('alteração-senha', async () => {
      checkPassword(password, confirmation);
      const profile = await activeProfile();
      if (!profile || !current || current.length > 128 || !(await verify(profile, current))) {
        throw new AuthError('A senha atual está incorreta.');
      }
      const salt = await timed('aleatoriedade', () => randomHex(16));
      await savePassword(profile.id, password, salt);
    }),
    logout: () => run('logout', () => timed('securestore:remoção-sessão', () => vault.remove(sessionKey))),
  };
}
