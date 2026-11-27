import { DomainError, invalidData } from '../errors/domain-error';
import { readOneOf, readRecord } from '../rules/input';
import { categoryIdForType, transactionTypes, type CategoryId, type TransactionType } from './category';
import { localDate, type LocalDate } from './dates';
import { entityId, type EntityId } from './identifiers';
import { readRecordMetadata, type RecordMetadata } from './metadata';
import { positiveMoney, type Money } from './money';

export type FinancialSource =
  | Readonly<{ kind: 'account'; id: EntityId<'account'> }>
  | Readonly<{ kind: 'card'; id: EntityId<'card'> }>;

export type TransactionData = RecordMetadata & Readonly<{
  id: EntityId<'transaction'>;
  type: TransactionType;
  amount: Money;
  date: LocalDate;
  categoryId: CategoryId;
  source: FinancialSource;
  description?: string;
}>;

function readSource(value: unknown): FinancialSource {
  const record = readRecord(value, 'source');
  const kind = readOneOf(record.kind, ['account', 'card'], 'source.kind');
  if (kind === 'account') {
    return Object.freeze({ kind, id: entityId(record.id, kind, 'source.id') });
  }
  return Object.freeze({ kind, id: entityId(record.id, kind, 'source.id') });
}

export function assertCompatibleTransactionSource(type: TransactionType, source: FinancialSource): void {
  if (type === 'income' && source.kind === 'card') {
    throw new DomainError('INCOMPATIBLE_SOURCE', 'source', 'Receitas devem ser vinculadas a uma conta.');
  }
}

export class Transaction {
  readonly #data: TransactionData;

  private constructor(data: TransactionData) {
    this.#data = Object.freeze(data);
  }

  static create(input: unknown): Transaction {
    const record = readRecord(input, 'transaction');
    const type = readOneOf(record.type, transactionTypes, 'type');
    const source = readSource(record.source);
    assertCompatibleTransactionSource(type, source);
    const { description } = record;
    if (description !== undefined && typeof description !== 'string') {
      invalidData('description', 'Informe uma descrição em texto.');
    }
    const trimmedDescription = description?.trim();

    return new Transaction({
      id: entityId(record.id, 'transaction'),
      type,
      amount: positiveMoney(record.amount),
      date: localDate(record.date),
      categoryId: categoryIdForType(record.categoryId, type),
      source,
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
      ...readRecordMetadata(record),
    });
  }

  isExpense(): boolean {
    return this.#data.type === 'expense';
  }

  toData(): TransactionData {
    return this.#data;
  }
}
