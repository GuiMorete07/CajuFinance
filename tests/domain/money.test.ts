import { addMoney, moneyFromCents, parseMoneyPtBr, subtractMoney } from '../../src/domain';
import { expectDomainError } from './expect-domain-error';

describe('Money', () => {
  test.each([
    ['125,90', 12590],
    ['12,3', 1230],
    ['12', 1200],
    ['0,10', 10],
    ['  -1,25  ', -125],
    ['-0,00', 0],
    ['90071992547409,91', Number.MAX_SAFE_INTEGER],
    ['-90071992547409,91', Number.MIN_SAFE_INTEGER],
    ['00090071992547409,91', Number.MAX_SAFE_INTEGER],
  ])('converte %s em %d centavos', (input, expected) => {
    expect(parseMoneyPtBr(input)).toBe(expected);
  });

  test.each([
    undefined, null, '', '   ', '1e2', '12.34', '1.234,56',
    '10,005', '12,', ',12', '90071992547409,92', '-90071992547409,92', '9'.repeat(4096),
  ])('rejeita texto inválido ou fora da faixa (%p)', (input) => {
    expectDomainError(() => parseMoneyPtBr(input), 'INVALID_DATA', 'amount');
  });

  test.each([NaN, Infinity, -Infinity, 0.5, 1.01, Number.MAX_SAFE_INTEGER + 1, Number.MIN_SAFE_INTEGER - 1, '100'])(
    'rejeita centavos inválidos (%p)',
    (input) => expectDomainError(() => moneyFromCents(input), 'INVALID_DATA', 'amount'),
  );

  test('soma e subtrai exatamente, com resultados negativos ou zero', () => {
    expect(addMoney(parseMoneyPtBr('0,10'), parseMoneyPtBr('0,20'))).toBe(30);
    expect(subtractMoney(moneyFromCents(2500), moneyFromCents(3000))).toBe(-500);
    expect(subtractMoney(moneyFromCents(100), moneyFromCents(100))).toBe(0);
    expect(addMoney(moneyFromCents(Number.MAX_SAFE_INTEGER - 1), moneyFromCents(1)))
      .toBe(Number.MAX_SAFE_INTEGER);
  });

  test('rejeita estouro positivo e negativo nos resultados', () => {
    expectDomainError(() => addMoney(moneyFromCents(Number.MAX_SAFE_INTEGER), moneyFromCents(1)), 'MONEY_OVERFLOW', 'amount');
    expectDomainError(() => subtractMoney(moneyFromCents(Number.MIN_SAFE_INTEGER), moneyFromCents(1)), 'MONEY_OVERFLOW', 'amount');
  });
});
