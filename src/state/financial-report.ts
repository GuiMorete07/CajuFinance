import { sumMoneyExact, type CategoryId, type TransactionData, type TransactionFilters } from '@/domain';
import { selectCategoryById, selectTransactions, selectTransactionTotal } from '@/state/financial-selectors';
import type { FinancialState } from '@/state/financial-state';

export type ReportPeriod = Pick<TransactionFilters, 'from' | 'to'>;

export function selectFinancialReport(state: FinancialState, period: ReportPeriod) {
  const transactions = selectTransactions(state, period);
  const income = selectTransactionTotal(state, 'income', period);
  const expenses = selectTransactionTotal(state, 'expense', period);
  const byCategory = new Map<CategoryId, TransactionData['amount'][]>();
  const byMonth = new Map<string, number[]>();

  for (const { date, type, amount, categoryId } of transactions) {
    const month = date.slice(0, 7);
    const monthly = byMonth.get(month) ?? [];
    monthly.push(type === 'income' ? amount : -amount);
    byMonth.set(month, monthly);
    if (type === 'expense') {
      const amounts = byCategory.get(categoryId) ?? [];
      amounts.push(amount);
      byCategory.set(categoryId, amounts);
    }
  }

  const categories = [...byCategory].map(([id, amounts]) => ({
    id, label: selectCategoryById(id)?.name ?? id, amount: sumMoneyExact(amounts),
  })).sort((first, second) => second.amount - first.amount || first.label.localeCompare(second.label));

  const months = [...byMonth.keys()].sort().map((month) => ({
    month, result: sumMoneyExact(byMonth.get(month) ?? []),
  }));

  return { income, expenses, categories, months };
}
