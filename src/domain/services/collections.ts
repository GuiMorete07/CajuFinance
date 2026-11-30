import { DomainError } from '../errors/domain-error';
import type { Account } from '../models/account';
import type { Budget } from '../models/budget';
import type { Card } from '../models/card';
import type { Goal, GoalMovement } from '../models/goal';
import type { EntityId } from '../models/identifiers';
import type { InvoicePayment } from '../models/invoice-payment';
import type { TransactionData } from '../models/transaction';

export type FinancialCollections = Readonly<{
  accounts: readonly Account[];
  cards: readonly Card[];
  transactions: readonly TransactionData[];
  budgets: readonly Budget[];
  goals: readonly Goal[];
  goalMovements: readonly GoalMovement[];
  invoicePayments?: readonly InvoicePayment[];
}>;

export type EditableFinancialCollection = Exclude<keyof FinancialCollections, 'invoicePayments'>;

export function assertUniqueRecordIds(records: Iterable<Readonly<{ id: EntityId }>>): void {
  const ids = new Set<EntityId>();
  for (const { id } of records) {
    if (ids.has(id)) throw new DomainError('DUPLICATE_ID', 'id', 'Há registros com o mesmo identificador.');
    ids.add(id);
  }
}

/** Recebe registros imutáveis das fábricas e isola os arrays do chamador. */
export function createFinancialCollections(records: FinancialCollections): FinancialCollections {
  const collections = {
    accounts: Object.freeze([...records.accounts]),
    cards: Object.freeze([...records.cards]),
    transactions: Object.freeze([...records.transactions]),
    budgets: Object.freeze([...records.budgets]),
    goals: Object.freeze([...records.goals]),
    goalMovements: Object.freeze([...records.goalMovements]),
    ...(records.invoicePayments?.length ? { invoicePayments: Object.freeze([...records.invoicePayments]) } : {}),
  } satisfies FinancialCollections;
  for (const collection of Object.values(collections)) {
    assertUniqueRecordIds(collection);
  }
  return Object.freeze(collections);
}
