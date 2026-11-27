import { DomainError } from '../errors/domain-error';
import type { Card } from '../models/card';
import type { GoalMovement } from '../models/goal';
import type { EntityId } from '../models/identifiers';
import { assertCompatibleTransactionSource, type TransactionData } from '../models/transaction';
import type { FinancialCollections } from './collections';

export function findRecordById<RecordType extends Readonly<{ id: EntityId }>>(
  records: readonly RecordType[],
  id: NoInfer<RecordType['id']>,
): RecordType | undefined {
  return records.find((record) => record.id === id);
}

export function requireReference<RecordType extends Readonly<{ id: EntityId }>>(
  records: readonly RecordType[],
  id: NoInfer<RecordType['id']>,
  field: string,
  message: string,
): RecordType {
  const record = findRecordById(records, id);
  if (!record) throw new DomainError('MISSING_REFERENCE', field, message);
  return record;
}

export function resolveCardAccount(card: Card, collections: Pick<FinancialCollections, 'accounts'>) {
  return requireReference(collections.accounts, card.accountId, 'accountId', 'A conta do cartão não existe.');
}

export function resolveTransactionAccount(
  transaction: Pick<TransactionData, 'type' | 'source'>,
  collections: Pick<FinancialCollections, 'accounts' | 'cards'>,
) {
  const { type, source } = transaction;
  assertCompatibleTransactionSource(type, source);

  if (source.kind === 'account') {
    return requireReference(collections.accounts, source.id, 'source.id', 'A conta da transação não existe.');
  }
  const card = requireReference(collections.cards, source.id, 'source.id', 'O cartão da transação não existe.');
  return resolveCardAccount(card, collections);
}

export function resolveGoalMovementReferences(
  movement: GoalMovement,
  collections: Pick<FinancialCollections, 'accounts' | 'goals'>,
) {
  const account = requireReference(collections.accounts, movement.accountId, 'accountId', 'A conta do movimento não existe.');
  const goal = requireReference(collections.goals, movement.goalId, 'goalId', 'A meta do movimento não existe.');
  return Object.freeze({ account, goal });
}
