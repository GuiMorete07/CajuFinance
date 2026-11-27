import { DomainError } from '../errors/domain-error';
import { moneyFromCents, type Money } from '../models/money';

const minSafeCents = BigInt(Number.MIN_SAFE_INTEGER);
const maxSafeCents = BigInt(Number.MAX_SAFE_INTEGER);

export function sumCentsExact(values: Iterable<number>): bigint {
  let total = 0n;
  for (const value of values) {
    total += BigInt(moneyFromCents(value));
  }

  return total;
}

export function moneyFromExactCents(total: bigint): Money {
  if (total < minSafeCents || total > maxSafeCents) {
    throw new DomainError('MONEY_OVERFLOW', 'amount', 'O total ultrapassa o limite monetário seguro.');
  }
  return moneyFromCents(Number(total));
}

export function sumMoneyExact(values: Iterable<number>): Money {
  return moneyFromExactCents(sumCentsExact(values));
}

export function utilizationPercentOf(amount: bigint, limit: bigint): number {
  const scaled = amount * 100n;
  return Number(scaled / limit) + Number(scaled % limit) / Number(limit);
}
