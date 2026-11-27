import { DomainError } from '../../src/domain';

export function expectDomainError(action: () => unknown, code: DomainError['code'], field: string) {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toMatchObject({
      code,
      field,
      kind: code === 'INVALID_DATA' ? 'invalid-data' : 'invariant-violation',
    });
    return;
  }
  throw new Error(`Esperava DomainError (${code}) no campo ${field}.`);
}
