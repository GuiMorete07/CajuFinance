import { readRecord } from '../rules/input';
import { localDate, utcTimestamp, type LocalDate, type UtcTimestamp } from './dates';
import { entityId, type EntityId } from './identifiers';
import { positiveMoney, type Money } from './money';

export type InvoicePayment = Readonly<{
  id: EntityId<'invoice-payment'>;
  cardId: EntityId<'card'>;
  accountId: EntityId<'account'>;
  closingDate: LocalDate;
  date: LocalDate;
  amount: Money;
  createdAt: UtcTimestamp;
}>;

export function createInvoicePayment(input: unknown): InvoicePayment {
  const record = readRecord(input, 'invoicePayment');
  return Object.freeze({
    id: entityId(record.id, 'invoice-payment'),
    cardId: entityId(record.cardId, 'card', 'cardId'),
    accountId: entityId(record.accountId, 'account', 'accountId'),
    closingDate: localDate(record.closingDate, 'closingDate'),
    date: localDate(record.date),
    amount: positiveMoney(record.amount),
    createdAt: utcTimestamp(record.createdAt, 'createdAt'),
  });
}
