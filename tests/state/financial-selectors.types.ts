import type { Account, Budget, Card, Goal, GoalMovement, TransactionData } from '@/domain';
import { selectRecordById, selectRecords } from '@/state/financial-selectors';
import type { FinancialState } from '@/state/financial-state';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends
  (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;

export type CollectionContracts = [
  Assert<Equal<ReturnType<typeof selectRecords<'accounts'>>, readonly Account[]>>,
  Assert<Equal<ReturnType<typeof selectRecords<'cards'>>, readonly Card[]>>,
  Assert<Equal<ReturnType<typeof selectRecords<'transactions'>>, readonly TransactionData[]>>,
  Assert<Equal<ReturnType<typeof selectRecords<'budgets'>>, readonly Budget[]>>,
  Assert<Equal<ReturnType<typeof selectRecords<'goals'>>, readonly Goal[]>>,
  Assert<Equal<ReturnType<typeof selectRecords<'goalMovements'>>, readonly GoalMovement[]>>,
];

export type RecordContracts = [
  Assert<Equal<ReturnType<typeof selectRecordById<'accounts'>>, Account | undefined>>,
  Assert<Equal<ReturnType<typeof selectRecordById<'cards'>>, Card | undefined>>,
  Assert<Equal<ReturnType<typeof selectRecordById<'transactions'>>, TransactionData | undefined>>,
  Assert<Equal<ReturnType<typeof selectRecordById<'budgets'>>, Budget | undefined>>,
  Assert<Equal<ReturnType<typeof selectRecordById<'goals'>>, Goal | undefined>>,
  Assert<Equal<ReturnType<typeof selectRecordById<'goalMovements'>>, GoalMovement | undefined>>,
];

export type IdentifierContracts = [
  Assert<Equal<Parameters<typeof selectRecordById<'accounts'>>[2], Account['id']>>,
  Assert<Equal<Parameters<typeof selectRecordById<'cards'>>[2], Card['id']>>,
  Assert<Equal<Parameters<typeof selectRecordById<'transactions'>>[2], TransactionData['id']>>,
  Assert<Equal<Parameters<typeof selectRecordById<'budgets'>>[2], Budget['id']>>,
  Assert<Equal<Parameters<typeof selectRecordById<'goals'>>[2], Goal['id']>>,
  Assert<Equal<Parameters<typeof selectRecordById<'goalMovements'>>[2], GoalMovement['id']>>,
];

// Este arquivo é verificado pelo TypeScript e fica fora da descoberta do Jest.
export function verifyInferredIdentifiers(state: FinancialState): void {
  selectRecordById(state, 'accounts', 'account:1');
  selectRecordById(state, 'cards', 'card:1');
  selectRecordById(state, 'transactions', 'transaction:1');
  selectRecordById(state, 'budgets', 'budget:1');
  selectRecordById(state, 'goals', 'goal:1');
  selectRecordById(state, 'goalMovements', 'goal-movement:1');

  // @ts-expect-error A coleção de contas não aceita ID de cartão.
  selectRecordById(state, 'accounts', 'card:1');
  // @ts-expect-error A coleção de cartões não aceita ID de transação.
  selectRecordById(state, 'cards', 'transaction:1');
  // @ts-expect-error A coleção de transações não aceita ID de orçamento.
  selectRecordById(state, 'transactions', 'budget:1');
  // @ts-expect-error A coleção de orçamentos não aceita ID de meta.
  selectRecordById(state, 'budgets', 'goal:1');
  // @ts-expect-error A coleção de metas não aceita ID de movimento.
  selectRecordById(state, 'goals', 'goal-movement:1');
  // @ts-expect-error A coleção de movimentos não aceita ID de conta.
  selectRecordById(state, 'goalMovements', 'account:1');
}
