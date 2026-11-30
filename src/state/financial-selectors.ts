import {
  calculateAccountBalance,
  calculateAccountExpenses,
  calculateAccountIncome,
  calculateAccountReserve,
  calculateAvailableBalance,
  calculateBudgetUsage,
  calculateConsolidatedAvailableBalance,
  calculateConsolidatedReserve,
  calculateGoalProgress,
  calculateGoalReserve,
  calculateNetWorth,
  categories,
  filterTransactions,
  findRecordById,
  requireReference,
  resolveCardAccount,
  resolveTransactionAccount,
  sumMoneyExact,
  type Account,
  type Budget,
  type BudgetUsage,
  type Category,
  type CategoryId,
  type EntityId,
  type EditableFinancialCollection,
  type FinancialCollections,
  type GoalMovement,
  type GoalProgress,
  type Money,
  type TransactionData,
  type TransactionFilters,
  type TransactionType,
  type YearMonth,
} from '@/domain';
import type { FinancialState } from './financial-state';

type Collection = EditableFinancialCollection;
type FinancialRecord<Key extends Collection> = FinancialCollections[Key][number];

export function selectRecords<Key extends Collection>(state: FinancialState, collection: Key): FinancialCollections[Key] {
  return state.collections[collection];
}

export function selectRecordById<Key extends Collection>(
  state: FinancialState,
  collection: Key,
  id: NoInfer<FinancialRecord<Key>['id']>,
): FinancialRecord<Key> | undefined {
  return findRecordById<FinancialRecord<Key>>(selectRecords(state, collection), id);
}

export function selectAccountBalance(state: FinancialState, id: EntityId<'account'>): Money {
  return calculateAccountBalance(state.collections, id);
}

export function selectAccountReserve(state: FinancialState, id: EntityId<'account'>): Money {
  return calculateAccountReserve(state.collections, id);
}

export function selectAvailableBalance(state: FinancialState, id: EntityId<'account'>): Money {
  return calculateAvailableBalance(state.collections, id);
}

export function selectCardAccount(state: FinancialState, id: EntityId<'card'>): Account {
  const card = requireReference(state.collections.cards, id, 'id', 'O cartão informado não existe.');
  return resolveCardAccount(card, state.collections);
}

export function selectTransactionAccount(state: FinancialState, id: EntityId<'transaction'>): Account {
  const transaction = requireReference(state.collections.transactions, id, 'id', 'A transação informada não existe.');
  return resolveTransactionAccount(transaction, state.collections);
}

export function selectTransactions(state: FinancialState, filters?: TransactionFilters): readonly TransactionData[] {
  return filters === undefined ? state.collections.transactions : filterTransactions(state.collections, filters);
}

export function selectAccountIncome(state: FinancialState, id: EntityId<'account'>): Money {
  return calculateAccountIncome(state.collections, id);
}

export function selectAccountExpenses(state: FinancialState, id: EntityId<'account'>): Money {
  return calculateAccountExpenses(state.collections, id);
}

export function selectCategories(): readonly Category[] {
  return categories;
}

export function selectCategoryById(id: CategoryId): Category | undefined {
  return categories.find((category) => category.id === id);
}

export function selectBudgetByCategoryAndPeriod(
  state: FinancialState, categoryId: CategoryId, period: YearMonth,
): Budget | undefined {
  return state.collections.budgets.find((budget) => budget.categoryId === categoryId && budget.period === period);
}

export function selectBudgetUsage(state: FinancialState, id: EntityId<'budget'>): BudgetUsage {
  const budget = requireReference(state.collections.budgets, id, 'id', 'O orçamento informado não existe.');
  return calculateBudgetUsage(budget, state.collections);
}

export function selectGoalMovements(state: FinancialState, id: EntityId<'goal'>): readonly GoalMovement[] {
  requireReference(state.collections.goals, id, 'id', 'A meta informada não existe.');
  return Object.freeze(state.collections.goalMovements.filter(({ goalId }) => goalId === id));
}

export function selectGoalReserve(
  state: FinancialState, accountId: EntityId<'account'>, goalId: EntityId<'goal'>,
): Money {
  return calculateGoalReserve(state.collections, accountId, goalId);
}

export function selectGoalProgress(state: FinancialState, id: EntityId<'goal'>): GoalProgress {
  const goal = requireReference(state.collections.goals, id, 'id', 'A meta informada não existe.');
  return calculateGoalProgress(goal, state.collections);
}

export function selectNetWorth(state: FinancialState): Money {
  return calculateNetWorth(state.collections);
}

export function selectConsolidatedReserve(state: FinancialState): Money {
  return calculateConsolidatedReserve(state.collections);
}

export function selectConsolidatedAvailableBalance(state: FinancialState): Money {
  return calculateConsolidatedAvailableBalance(state.collections);
}

export function selectTransactionTotal(
  state: FinancialState, type: TransactionType, filters?: Omit<TransactionFilters, 'type'>,
): Money {
  const transactions = filterTransactions(state.collections, { ...filters, type });
  return sumMoneyExact(transactions.map(({ amount }) => amount));
}
