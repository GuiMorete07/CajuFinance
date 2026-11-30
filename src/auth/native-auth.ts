import { argon2idAsync } from '@noble/hashes/argon2.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { AuthError, createLocalAuth } from './local-auth';
import { reportAuthTiming } from './auth-timing';

const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

async function securely<Result>(operation: () => Promise<Result>, message: string): Promise<Result> {
  try {
    return await operation();
  } catch {
    throw new AuthError(message);
  }
}

export const localAuth = createLocalAuth({
  read: (key) => securely(() => SecureStore.getItemAsync(key, options), 'Não foi possível ler o armazenamento seguro deste dispositivo.'),
  write: (key, value) => securely(() => SecureStore.setItemAsync(key, value, options), 'Não foi possível gravar no armazenamento seguro deste dispositivo.'),
  remove: (key) => securely(() => SecureStore.deleteItemAsync(key, options), 'Não foi possível remover a sessão do armazenamento seguro.'),
}, (bytes) => securely(async () => bytesToHex(await getRandomBytesAsync(bytes)), 'Não foi possível gerar os dados seguros da conta.'),
(password, salt, algorithm) => securely(async () => {
  const saltBytes = hexToBytes(salt);
  const hash = algorithm === 'argon2id-v1'
    ? await argon2idAsync(password, saltBytes, { m: 19456, t: 2, p: 1, dkLen: 32, asyncTick: 32, maxmem: 24 * 1024 ** 2 })
    : await scryptAsync(password, saltBytes, { N: 2 ** 15, r: 8, p: 3, dkLen: 32, asyncTick: 32, maxmem: 40 * 1024 ** 2 });
  return bytesToHex(hash);
}, 'Não foi possível processar a senha neste dispositivo.'),
reportAuthTiming);
