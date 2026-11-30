import { DomainError } from '../errors/domain-error';
import type { TransactionType } from '../models/category';
import type { EntityId } from '../models/identifiers';
import type { Money } from '../models/money';
import type { FinancialCollections } from './collections';
import { moneyFromExactCents, sumCentsExact, sumMoneyExact } from './money-aggregation';
import { findRecordById, requireReference, resolveTransactionAccount } from './references';

type BalanceCollections = Pick<FinancialCollections, 'accounts' | 'cards' | 'transactions' | 'invoicePayments'>;

function isCreditPurchase(transaction: BalanceCollections['transactions'][number], cards: BalanceCollections['cards']) {
  const { source } = transaction;
  return source.kind === 'card' && findRecordById(cards, source.id)?.type === 'credit';
}

function* accountAmounts(
  collections: BalanceCollections,
  accountId: EntityId<'account'>,
  type?: TransactionType,
): Iterable<number> {
  const account = requireReference(collections.accounts, accountId, 'accountId', 'A conta informada não existe.');
  if (type === undefined) {
    yield account.openingBalance;
    for (const payment of collections.invoicePayments ?? []) {
      if (payment.accountId === accountId) yield -payment.amount;
    }
  }

  for (const transaction of collections.transactions) {
    if (type !== undefined && transaction.type !== type) continue;
    if (resolveTransactionAccount(transaction, collections).id === accountId
      && (type !== undefined || !isCreditPurchase(transaction, collections.cards))) {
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

function* consolidatedAmounts(collections: BalanceCollections, cashOnly: boolean): Iterable<number> {
  for (const account of collections.accounts) yield account.openingBalance;
  for (const transaction of collections.transactions) {
    resolveTransactionAccount(transaction, collections);
    if (cashOnly && isCreditPurchase(transaction, collections.cards)) continue;
    yield transaction.type === 'expense' ? -transaction.amount : transaction.amount;
  }
  if (cashOnly) {
    for (const payment of collections.invoicePayments ?? []) yield -payment.amount;
  }
}

export function calculateNetWorth(collections: BalanceCollections): Money {
  return moneyFromExactCents(netWorthCents(collections));
}

export function netWorthCents(collections: BalanceCollections): bigint {
  return sumCentsExact(consolidatedAmounts(collections, false));
}

export function consolidatedCashCents(collections: BalanceCollections): bigint {
  return sumCentsExact(consolidatedAmounts(collections, true));
}
