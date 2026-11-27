import { readRecord } from '../rules/input';
import { categoryIdForType, type CategoryId } from './category';
import { yearMonth, type YearMonth } from './dates';
import { entityId, type EntityId } from './identifiers';
import { readRecordMetadata, type RecordMetadata } from './metadata';
import { positiveMoney, type Money } from './money';

export type Budget = RecordMetadata & Readonly<{
  id: EntityId<'budget'>;
  categoryId: CategoryId;
  period: YearMonth;
  limit: Money;
}>;

export function createBudget(input: unknown): Budget {
  const record = readRecord(input, 'budget');
  return Object.freeze({
    id: entityId(record.id, 'budget'),
    categoryId: categoryIdForType(record.categoryId, 'expense'),
    period: yearMonth(record.period),
    limit: positiveMoney(record.limit, 'limit'),
    ...readRecordMetadata(record),
  });
}
