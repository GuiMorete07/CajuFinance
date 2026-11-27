import { DomainError, invalidData } from '../errors/domain-error';
import type { CategoryId, TransactionType } from '../models/category';
import { localDate, type LocalDate } from '../models/dates';
import type { EntityId } from '../models/identifiers';
import { Transaction, type TransactionData } from '../models/transaction';
import type { FinancialCollections } from './collections';
import { resolveTransactionAccount } from './references';

type TransactionReferences = Pick<FinancialCollections, 'accounts' | 'cards'>;

export function validateTransaction(input: unknown, collections: TransactionReferences, today: LocalDate): TransactionData {
  const currentDate = localDate(today, 'today');
  const transaction = Transaction.create(input).toData();
  const account = resolveTransactionAccount(transaction, collections);
  if (transaction.date < account.openingDate || transaction.date > currentDate) {
    throw new DomainError(
      'TRANSACTION_DATE_OUT_OF_RANGE',
      'date',
      'A data da transação deve estar entre a data-base da conta e o dia atual.',
    );
  }
  return transaction;
}

export type TransactionFilters = Readonly<{
  from?: LocalDate;
  to?: LocalDate;
  type?: TransactionType;
  categoryId?: CategoryId;
  accountId?: EntityId<'account'>;
  cardId?: EntityId<'card'>;
}>;

export function filterTransactions(
  collections: TransactionReferences & Pick<FinancialCollections, 'transactions'>,
  filters: TransactionFilters = {},
): readonly TransactionData[] {
  const { from, to, type, categoryId, accountId, cardId } = filters;
  if (from !== undefined) localDate(from, 'from');
  if (to !== undefined) localDate(to, 'to');
  if (from !== undefined && to !== undefined && from > to) {
    invalidData('to', 'A data final do filtro deve ser igual ou posterior à inicial.');
  }

  return Object.freeze(collections.transactions.filter((transaction) => {
    const { date, source } = transaction;
    return (from === undefined || date >= from)
      && (to === undefined || date <= to)
      && (type === undefined || transaction.type === type)
      && (categoryId === undefined || transaction.categoryId === categoryId)
      && (cardId === undefined || (source.kind === 'card' && source.id === cardId))
      && (accountId === undefined || resolveTransactionAccount(transaction, collections).id === accountId);
  }));
}
