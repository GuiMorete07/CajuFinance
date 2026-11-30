import { act, renderHook } from '@testing-library/react-native';

import { AuthError } from '@/auth/local-auth';
import { useAuthAction } from '@/screens/auth-ui';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

afterEach(() => { jest.useRealTimers(); });

test('encerra a animação de uma gravação demorada e aguarda a confirmação sem reenviar', async () => {
  jest.useFakeTimers();
  const { result } = await renderHook(useAuthAction);
  let resolveSave!: () => void;
  const save = jest.fn(() => new Promise<void>((resolve) => { resolveSave = resolve; }));
  const onSuccess = jest.fn();
  let operation!: Promise<void>;

  await act(() => { operation = result.current.run(save, 'Gravado.', onSuccess); });
  expect(result.current.loading).toBe(true);
  await act(() => { jest.advanceTimersByTime(20_000); });
  expect(result.current.loading).toBe(false);
  expect(result.current.error).toMatch(/ainda não foi confirmada/);
  expect(result.current.busy).toBe(true);
  await act(async () => { await result.current.run(save); });
  expect(save).toHaveBeenCalledTimes(1);

  await act(async () => { resolveSave(); await operation; });
  expect(result.current.busy).toBe(false);
  expect(result.current.error).toBeUndefined();
  expect(result.current.feedback).toBe('Gravado.');
  expect(onSuccess).toHaveBeenCalledTimes(1);
});

test('mostra a falha do armazenamento seguro e libera a próxima tentativa', async () => {
  const { result } = await renderHook(useAuthAction);
  await act(async () => {
    await result.current.run(async () => { throw new AuthError('Falha no armazenamento seguro.'); });
  });
  expect(result.current.error).toBe('Falha no armazenamento seguro.');
  expect(result.current.loading).toBe(false);
  expect(result.current.busy).toBe(false);
  await act(async () => { await result.current.run(async () => {}, 'Operação concluída.'); });
  expect(result.current.error).toBeUndefined();
  expect(result.current.feedback).toBe('Operação concluída.');
});
