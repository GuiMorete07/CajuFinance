import { DomainError, invalidData } from '../errors/domain-error';

declare const moneyBrand: unique symbol;
export type Money = number & { readonly [moneyBrand]: true };
const maxSafeCents = String(Number.MAX_SAFE_INTEGER);

function isMoney(value: unknown): value is Money {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

export function moneyFromCents(value: unknown, field = 'amount'): Money {
  // Normaliza -0 para manter a representação estável ao serializar.
  const cents = value === 0 ? 0 : value;
  if (!isMoney(cents)) invalidData(field, 'Informe um valor em centavos inteiros seguros.');
  return cents;
}

export function parseMoneyPtBr(value: unknown): Money {
  const match = typeof value === 'string' ? /^(-?)(\d+)(?:,(\d{1,2}))?$/.exec(value.trim()) : null;
  if (!match) invalidData('amount', 'Informe um valor em reais com até duas casas decimais.');

  const [, sign, reais, decimals = ''] = match;
  const magnitude = (reais + decimals.padEnd(2, '0')).replace(/^0+/, '') || '0';
  if (
    magnitude.length > maxSafeCents.length ||
    (magnitude.length === maxSafeCents.length && magnitude > maxSafeCents)
  ) {
    invalidData('amount', 'Informe um valor em centavos inteiros seguros.');
  }
  return moneyFromCents(Number(sign + magnitude));
}

export function positiveMoney(value: unknown, field = 'amount'): Money {
  const amount = moneyFromCents(value, field);
  if (amount <= 0) throw new DomainError('NON_POSITIVE_AMOUNT', field, 'O valor deve ser maior que zero.');
  return amount;
}

function checkedResult(value: number): Money {
  if (!isMoney(value)) {
    throw new DomainError('MONEY_OVERFLOW', 'amount', 'O resultado ultrapassa o limite monetário seguro.');
  }
  return moneyFromCents(value);
}

export function addMoney(left: Money, right: Money): Money {
  return checkedResult(left + right);
}

export function subtractMoney(left: Money, right: Money): Money {
  return checkedResult(left - right);
}
