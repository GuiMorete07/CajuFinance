import { DomainError } from '../errors/domain-error';
import type { TransactionType } from '../models/category';
import type { EntityId } from '../models/identifiers';
import type { Money } from '../models/money';
import type { FinancialCollections } from './collections';
import { moneyFromExactCents, sumCentsExact, sumMoneyExact } from './money-aggregation';
import { requireReference, resolveTransactionAccount } from './references';

type BalanceCollections = Pick<FinancialCollections, 'accounts' | 'cards' | 'transactions'>;

function* accountAmounts(
  collections: BalanceCollections,
  accountId: EntityId<'account'>,
  type?: TransactionType,
): Iterable<number> {
  const account = requireReference(collections.accounts, accountId, 'accountId', 'A conta informada não existe.');
  if (type === undefined) yield account.openingBalance;

  for (const transaction of collections.transactions) {
    if (type !== undefined && transaction.type !== type) continue;
    if (resolveTransactionAccount(transaction, collections).id === accountId) {
      yield type === undefined && transaction.type === 'expense' ? -transaction.amount : transaction.amount;
    }
  }
}

export function calculateAccountIncome(collections: BalanceCollections, accountId: EntityId<'account'>): Money {
  return sumMoneyExact(accountAmounts(collections, accountId, 'income'));
}

export function calculateAccountExpenses(collections: BalanceCollections, accountId: EntityId<'account'>): Money {
  return sumMoneyExact(accountAmounts(collections, accountId, 'expense'));
}

export function calculateAccountBalance(collections: BalanceCollections, accountId: EntityId<'account'>): Money {
  return sumMoneyExact(accountAmounts(collections, accountId));
}

export function accountBalanceCents(collections: BalanceCollections, accountId: EntityId<'account'>): bigint {
  return sumCentsExact(accountAmounts(collections, accountId));
}

function* netWorthAmounts(collections: BalanceCollections): Iterable<number> {
  for (const account of collections.accounts) yield account.openingBalance;
  for (const transaction of collections.transactions) {
    resolveTransactionAccount(transaction, collections);
    yield transaction.type === 'expense' ? -transaction.amount : transaction.amount;
  }
}

export function calculateNetWorth(collections: BalanceCollections): Money {
  return moneyFromExactCents(netWorthCents(collections));
}

export function netWorthCents(collections: BalanceCollections): bigint {
  return sumCentsExact(netWorthAmounts(collections));
}
