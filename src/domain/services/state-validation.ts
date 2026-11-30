import { DomainError, invalidData } from '../errors/domain-error';
import { createAccount } from '../models/account';
import { createBudget } from '../models/budget';
import { createCard } from '../models/card';
import { localDate, type LocalDate } from '../models/dates';
import { createGoal, createGoalMovement } from '../models/goal';
import { createInvoicePayment } from '../models/invoice-payment';
import { Transaction } from '../models/transaction';
import { readRecord } from '../rules/input';
import { validateBudget } from './budgets';
import { createFinancialCollections, type FinancialCollections } from './collections';
import { assertCreditState } from './credit-card-invoices';
import { assertAccountReserveCoverage } from './goals';
import { resolveCardAccount, resolveGoalMovementReferences } from './references';
import { validateTransaction } from './transactions';

function readCollection<T>(record: Record<string, unknown>, field: keyof FinancialCollections, create: (input: unknown) => T): T[] {
  const input = record[field];
  if (!Array.isArray(input)) invalidData(field, 'Informe uma lista de registros.');
  const records: T[] = [];
  for (let index = 0; index < input.length; index++) {
    const item = Object.getOwnPropertyDescriptor(input, index);
    if (!item || !Object.hasOwn(item, 'value')) invalidData(field, 'A lista deve conter registros próprios.');
    records.push(create(item.value));
  }
  return records;
}

export function readFinancialCollections(input: unknown): FinancialCollections {
  const record = readRecord(input, 'collections');
  return createFinancialCollections({
    accounts: readCollection(record, 'accounts', createAccount),
    cards: readCollection(record, 'cards', createCard),
    transactions: readCollection(record, 'transactions', (value) => Transaction.create(value).toData()),
    budgets: readCollection(record, 'budgets', createBudget),
    goals: readCollection(record, 'goals', createGoal),
    goalMovements: readCollection(record, 'goalMovements', createGoalMovement),
    ...(record.invoicePayments === undefined ? {} : {
      invoicePayments: readCollection(record, 'invoicePayments', createInvoicePayment),
    }),
  });
}

export function assertFinancialState(state: FinancialCollections, today: LocalDate): void {
  const currentDate = localDate(today, 'today');
  for (const card of state.cards) resolveCardAccount(card, state);
  for (const transaction of state.transactions) validateTransaction(transaction, state, currentDate);
  assertCreditState(state, currentDate);
  for (const budget of state.budgets) validateBudget(budget, state);
  for (const movement of state.goalMovements) {
    const { account } = resolveGoalMovementReferences(movement, state);
    if (movement.date < account.openingDate || movement.date > currentDate) {
      throw new DomainError(
        'GOAL_MOVEMENT_DATE_OUT_OF_RANGE', 'date',
        'A data do movimento deve estar entre a data-base da conta e o dia atual.',
      );
    }
  }
  for (const { id } of state.accounts) assertAccountReserveCoverage(state, id);
}

export function validateFinancialState(input: unknown, today: LocalDate): FinancialCollections {
  const state = readFinancialCollections(input);
  assertFinancialState(state, today);
  return state;
}
