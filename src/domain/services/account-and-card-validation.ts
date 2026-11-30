import { DomainError } from '../errors/domain-error';
import { createAccount, type Account } from '../models/account';
import { createCard, type Card } from '../models/card';
import type { FinancialCollections } from './collections';
import { findRecordById, resolveCardAccount, resolveTransactionAccount } from './references';

export function validateAccountHistory(
  input: unknown,
  collections: Pick<FinancialCollections, 'accounts' | 'cards' | 'transactions' | 'goalMovements'>,
): Account {
  const account = createAccount(input);
  // A conta proposta substitui a versão anterior somente para conferir o histórico.
  const references = {
    accounts: [...collections.accounts.filter(({ id }) => id !== account.id), account],
    cards: collections.cards,
  };
  const hasEarlierTransaction = collections.transactions.some((transaction) =>
    transaction.date < account.openingDate && resolveTransactionAccount(transaction, references).id === account.id,
  );
  const hasEarlierMovement = collections.goalMovements.some((movement) =>
    movement.accountId === account.id && movement.date < account.openingDate,
  );
  if (hasEarlierTransaction || hasEarlierMovement) {
    throw new DomainError(
      'OPENING_DATE_CONFLICT',
      'openingDate',
      'A data-base não pode ser posterior a uma movimentação da conta.',
    );
  }
  return account;
}

export function validateCardLink(
  input: unknown,
  collections: Pick<FinancialCollections, 'accounts' | 'cards' | 'transactions'>,
): Card {
  const card = createCard(input);
  resolveCardAccount(card, collections);
  const previous = findRecordById(collections.cards, card.id);
  if (previous && collections.transactions.some(
    ({ source }) => source.kind === 'card' && source.id === card.id,
  )) {
    if (previous.accountId !== card.accountId) {
      throw new DomainError('CARD_ACCOUNT_CHANGE_BLOCKED', 'accountId',
        'A conta vinculada não pode mudar enquanto houver compras no cartão.');
    }
    if ((previous.type === 'credit') !== (card.type === 'credit') ||
      (previous.type === 'credit' && card.type === 'credit'
        && (previous.closingDay !== card.closingDay || previous.dueDay !== card.dueDay))) {
      throw new DomainError('CARD_BILLING_CHANGE_BLOCKED', 'type',
        'O tipo e as datas da fatura não podem mudar enquanto houver compras no cartão.');
    }
  }
  return card;
}
