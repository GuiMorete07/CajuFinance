import { allocateEntityId, entityId, localDate, utcTimestamp, yearMonth } from '../../src/domain';
import { expectDomainError } from './expect-domain-error';

describe('datas e identificadores', () => {
  test.each(['0001-01-01', '2000-02-29', '2024-02-29', '2026-12-31'])(
    'preserva exatamente a data civil %s',
    (input) => expect(localDate(input)).toBe(input),
  );

  test.each([
    '0000-01-01', '1900-02-29', '2023-02-29', '2026-04-31', '2026-01-00',
    '2026-00-01', '2026-13-01', '2026-1-1', '2026-01-01\n',
    '01/01/2026', '2026-01-01T00:00:00Z',
  ])('rejeita formato ou data civil inválida (%s)', (input) => {
    expect(() => localDate(input)).toThrow(expect.objectContaining({ code: 'INVALID_DATA' }));
  });

  test('ordena datas civis e mantém o dia sem conversão de fuso', () => {
    const dates = ['2026-01-01', '2025-12-31', '2026-01-02'].map((input) => localDate(input));
    expect(dates.sort()).toEqual(['2025-12-31', '2026-01-01', '2026-01-02']);
    expect(JSON.parse(JSON.stringify(localDate('2026-01-01')))).toBe('2026-01-01');
  });

  test('aceita mês válido', () => expect(yearMonth('2026-12')).toBe('2026-12'));

  test.each(['2026-1', '2026-00', '2026-13', '0000-01', '2026-01\n', '2026-01-01'])(
    'rejeita período inválido (%s)',
    (input) => expectDomainError(() => yearMonth(input), 'INVALID_DATA', 'period'),
  );

  test('valida e normaliza metadados UTC', () => {
    expect(utcTimestamp('2026-01-01T23:59:59Z', 'createdAt')).toBe('2026-01-01T23:59:59.000Z');
    expect(utcTimestamp('2026-01-01T23:59:59.1Z', 'createdAt')).toBe('2026-01-01T23:59:59.100Z');
    for (const input of ['2026-04-31T10:00:00Z', '2026-01-01T24:00:00Z', '2026-01-01T10:00:00-03:00']) {
      expect(() => utcTimestamp(input, 'createdAt')).toThrow(
        expect.objectContaining({ code: 'INVALID_DATA', field: 'createdAt' }),
      );
    }
  });

  test('aloca IDs em sequência compartilhável entre tipos', () => {
    const account = allocateEntityId('account', 0);
    const card = allocateEntityId('card', account.sequence);
    expect(account).toEqual({ id: 'account:1', sequence: 1 });
    expect(card).toEqual({ id: 'card:2', sequence: 2 });
    expect(entityId(`goal:${Number.MAX_SAFE_INTEGER}`, 'goal')).toBe(`goal:${Number.MAX_SAFE_INTEGER}`);
  });

  test.each(['card:1', 'unknown:1', 'account:0', 'account:-1', 'account:1.5', 'account:01', 'account:+1', 'account:1e2', 'account:1\n', 'account:9007199254740992', 'cat:salary'])(
    'rejeita ID inválido ou de outro tipo (%s)',
    (id) => expectDomainError(() => entityId(id, 'account'), 'INVALID_DATA', 'id'),
  );

  test('rejeita sequência inválida ou esgotada', () => {
    expectDomainError(() => allocateEntityId('account', -1), 'INVALID_DATA', 'sequence');
    expectDomainError(() => allocateEntityId('account', Number.MAX_SAFE_INTEGER), 'ID_SEQUENCE_EXHAUSTED', 'sequence');
  });

  test('rejeita tipo desconhecido mesmo com prefixo correspondente', () => {
    expectDomainError(
      // @ts-expect-error Simula chamada JavaScript sem checagem estática.
      () => entityId('unknown:1', 'unknown'), 'INVALID_DATA', 'kind',
    );
    expectDomainError(
      // @ts-expect-error Simula chamada JavaScript sem checagem estática.
      () => allocateEntityId('unknown', 0), 'INVALID_DATA', 'kind',
    );
  });

  test.each([1.5, Number.MAX_SAFE_INTEGER + 1])('rejeita contador inválido %d', (sequence) => {
    expectDomainError(() => allocateEntityId('account', sequence), 'INVALID_DATA', 'sequence');
  });

  test.each(['account', 'card', 'transaction', 'budget', 'goal', 'goal-movement'] as const)(
    'preserva o prefixo %s no maior ID válido',
    (kind) => {
      const sequence = Number.MAX_SAFE_INTEGER;
      const id = `${kind}:${sequence}`;
      expect(allocateEntityId(kind, sequence - 1)).toEqual({ id, sequence });
      expect(entityId(id, kind)).toBe(id);
    },
  );
});
