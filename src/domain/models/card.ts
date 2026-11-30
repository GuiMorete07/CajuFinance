import { invalidData } from '../errors/domain-error';
import { readName, readRecord } from '../rules/input';
import { entityId, type EntityId } from './identifiers';
import { readRecordMetadata, type RecordMetadata } from './metadata';
import { positiveMoney, type Money } from './money';

type CardDetails = RecordMetadata & Readonly<{
  id: EntityId<'card'>;
  name: string;
  accountId: EntityId<'account'>;
}>;

export type CreditCard = CardDetails & Readonly<{
  type: 'credit';
  creditLimit: Money;
  closingDay: number;
  dueDay: number;
}>;

export type Card = CreditCard | (CardDetails & Readonly<{ type?: 'debit' }>);

export function billingDay(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 31) {
    invalidData(field, 'Informe um dia de 1 a 31.');
  }
  return value;
}

export function createCard(input: unknown): Card {
  const record = readRecord(input, 'card');
  const details = {
    id: entityId(record.id, 'card'),
    name: readName(record.name),
    accountId: entityId(record.accountId, 'account', 'accountId'),
    ...readRecordMetadata(record),
  };
  if (record.type === 'credit') {
    return Object.freeze({ ...details, type: 'credit', creditLimit: positiveMoney(record.creditLimit, 'creditLimit'),
      closingDay: billingDay(record.closingDay, 'closingDay'), dueDay: billingDay(record.dueDay, 'dueDay') });
  }
  if (record.type === 'debit') return Object.freeze({ ...details, type: 'debit' });
  if (record.type === undefined) return Object.freeze(details);
  return invalidData('type', 'Selecione débito ou crédito.');
}
