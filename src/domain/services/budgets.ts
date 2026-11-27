import { DomainError } from '../errors/domain-error';
import { createBudget, type Budget } from '../models/budget';
import { moneyFromCents, type Money } from '../models/money';
import type { FinancialCollections } from './collections';
import { sumMoneyExact, utilizationPercentOf } from './money-aggregation';

export function validateBudget(input: unknown, collections: Pick<FinancialCollections, 'budgets'>): Budget {
  const budget = createBudget(input);
  if (collections.budgets.some(({ id, categoryId, period }) =>
    id !== budget.id && categoryId === budget.categoryId && period === budget.period,
  )) {
    throw new DomainError(
      'DUPLICATE_BUDGET_PERIOD',
      'period',
      'Já existe um orçamento para esta categoria neste mês.',
    );
  }
  return budget;
}

export type BudgetUsage = Readonly<{
  limit: Money;
  consumed: Money;
  remaining: Money;
  exceeded: Money;
  utilizationPercent: number;
}>;

function* eligibleExpenses(
  budget: Budget,
  { transactions }: Pick<FinancialCollections, 'transactions'>,
): Iterable<Money> {
  for (const transaction of transactions) {
    if (transaction.type === 'expense' && transaction.categoryId === budget.categoryId
      && transaction.date.slice(0, 7) === budget.period) {
      yield transaction.amount;
    }
  }
}

const zero = moneyFromCents(0);

export function calculateBudgetUsage(
  budget: Budget,
  collections: Pick<FinancialCollections, 'transactions'>,
): BudgetUsage {
  const { limit } = budget;
  const consumed = sumMoneyExact(eligibleExpenses(budget, collections));
  const difference = sumMoneyExact([limit, -consumed]);

  return Object.freeze({
    limit,
    consumed,
    remaining: difference > 0 ? difference : zero,
    exceeded: difference < 0 ? moneyFromCents(-difference) : zero,
    utilizationPercent: utilizationPercentOf(BigInt(consumed), BigInt(limit)),
  });
}
