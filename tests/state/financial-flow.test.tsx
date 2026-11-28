import { act, renderHook } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { localDate, moneyFromCents, yearMonth } from '@/domain';
import type { FinancialCommand } from '@/state/financial-actions';
import { FinancialProvider, useFinancialCommands, useFinancialState, type FinancialCommandResult } from '@/state/financial-provider';
import {
  selectAccountBalance,
  selectAccountReserve,
  selectAvailableBalance,
  selectBudgetByCategoryAndPeriod,
  selectBudgetUsage,
  selectCardAccount,
  selectGoalMovements,
  selectGoalProgress,
  selectGoalReserve,
  selectNetWorth,
  selectRecordById,
  selectTransactionAccount,
  selectTransactions,
  selectTransactionTotal,
} from '@/state/financial-selectors';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const day = localDate('2026-11-27');
const period = yearMonth('2026-11');
const cents = moneyFromCents;
const now = () => new Date(2026, 10, 27, 12);

function Wrapper({ children }: PropsWithChildren) {
  return <FinancialProvider now={now}>{children}</FinancialProvider>;
}

test('integra lançamentos, orçamento e meta pela API pública do provedor', async () => {
  const { result } = await renderHook(() => ({ state: useFinancialState(), execute: useFinancialCommands() }), {
    wrapper: Wrapper,
  });
  const execute = result.current.execute;

  async function run(...commands: FinancialCommand[]) {
    const pending: Promise<FinancialCommandResult>[] = [];
    await act(() => { pending.push(...commands.map(execute)); });
    return Promise.all(pending);
  }

  const directExpense = {
    type: 'expense', amount: cents(1000), date: day, categoryId: 'cat:transport',
    source: { kind: 'account', id: 'account:1' },
  } as const;
  const results = await run(
    { type: 'create', kind: 'account', input: { name: 'Principal', openingBalance: cents(10000), openingDate: day } },
    { type: 'create', kind: 'account', input: { name: 'Secundária', openingBalance: cents(5000), openingDate: day } },
    { type: 'create', kind: 'card', input: { name: 'Cartão', accountId: 'account:1' } },
    {
      type: 'create', kind: 'transaction', input: {
        type: 'income', amount: cents(4000), date: day, categoryId: 'cat:salary',
        source: { kind: 'account', id: 'account:1' },
      },
    },
    { type: 'create', kind: 'transaction', input: directExpense },
    {
      type: 'create', kind: 'transaction', input: {
        type: 'expense', amount: cents(2000), date: day, categoryId: 'cat:food',
        source: { kind: 'card', id: 'card:3' },
      },
    },
    { type: 'create', kind: 'budget', input: { categoryId: 'cat:food', period, limit: cents(3000) } },
    { type: 'create', kind: 'goal', input: { name: 'Viagem', targetAmount: cents(4000) } },
  );
  expect(results.map((entry) => entry.status === 'applied' && entry.state.lastSequence)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  const withTransactions = result.current.state;
  expect(selectAccountBalance(withTransactions, 'account:1')).toBe(11000);
  expect(selectAccountBalance(withTransactions, 'account:2')).toBe(5000);
  expect(selectNetWorth(withTransactions)).toBe(16000);
  expect(selectTransactionTotal(withTransactions, 'income')).toBe(4000);
  expect(selectTransactionTotal(withTransactions, 'expense')).toBe(3000);
  expect(selectTransactionTotal(withTransactions, 'expense', { cardId: 'card:3' })).toBe(2000);
  expect(selectCardAccount(withTransactions, 'card:3').id).toBe('account:1');
  expect(selectTransactionAccount(withTransactions, 'transaction:6').id).toBe('account:1');
  expect(selectBudgetByCategoryAndPeriod(withTransactions, 'cat:food', period)?.id).toBe('budget:7');
  expect(selectBudgetUsage(withTransactions, 'budget:7')).toMatchObject({ consumed: 2000, remaining: 1000, exceeded: 0 });

  const movement = { accountId: 'account:1', goalId: 'goal:8' } as const;
  const [contribution, withdrawal] = await run(
    { type: 'record-movement', input: { ...movement, kind: 'contribution', amount: cents(3000) } },
    { type: 'record-movement', input: { ...movement, kind: 'withdrawal', amount: cents(1000) } },
  );
  if (contribution.status !== 'applied' || withdrawal.status !== 'applied') {
    throw new Error('Os dois movimentos da meta deveriam ser aplicados.');
  }
  expect(selectGoalProgress(contribution.state, 'goal:8')).toMatchObject({ accumulated: 3000, utilizationPercent: 75 });
  const reserved = withdrawal.state;
  expect(selectGoalProgress(reserved, 'goal:8')).toEqual({ accumulated: 2000, remaining: 2000, utilizationPercent: 50, completed: false });
  expect(selectGoalMovements(reserved, 'goal:8').map(({ id, accountId, kind }) => [id, accountId, kind])).toEqual([
    ['goal-movement:9', 'account:1', 'contribution'], ['goal-movement:10', 'account:1', 'withdrawal'],
  ]);
  expect(selectGoalReserve(reserved, 'account:1', 'goal:8')).toBe(2000);
  expect(selectAccountReserve(reserved, 'account:1')).toBe(2000);
  expect(selectAvailableBalance(reserved, 'account:1')).toBe(9000);
  expect(selectNetWorth(reserved)).toBe(16000);
  expect(selectTransactionTotal(reserved, 'income')).toBe(4000);
  expect(selectTransactionTotal(reserved, 'expense')).toBe(3000);

  const [blocked, invalid, edited, deleted] = await run(
    { type: 'delete', kind: 'account', id: 'account:1' },
    { type: 'create', kind: 'card', input: { name: 'Inválido', accountId: 'account:99' } },
    { type: 'update', kind: 'transaction', id: 'transaction:5', input: { ...directExpense, amount: cents(1200) } },
    { type: 'delete', kind: 'transaction', id: 'transaction:5' },
  );
  expect(blocked).toMatchObject({ status: 'rejected', error: { code: 'RECORD_IN_USE', field: 'accountId' } });
  expect(invalid).toMatchObject({ status: 'rejected', error: { code: 'MISSING_REFERENCE', field: 'accountId' } });
  if (edited.status !== 'applied' || deleted.status !== 'applied') {
    throw new Error('A edição e a exclusão da despesa direta deveriam ser aplicadas.');
  }
  expect(selectAccountBalance(edited.state, 'account:1')).toBe(10800);
  expect(selectTransactionTotal(edited.state, 'expense')).toBe(3200);
  const final = result.current.state;
  expect(final).toBe(deleted.state);
  expect([reserved.lastSequence, edited.state.lastSequence, final.lastSequence]).toEqual([10, 10, 10]);
  expect(selectRecordById(final, 'transactions', 'transaction:5')).toBeUndefined();
  expect(selectTransactions(final, { type: 'expense', accountId: 'account:1' }).map(({ id }) => id)).toEqual(['transaction:6']);
  expect(selectTransactionTotal(final, 'expense')).toBe(2000);
  expect(selectAccountBalance(final, 'account:1')).toBe(12000);
  expect(selectAvailableBalance(final, 'account:1')).toBe(10000);
  expect(selectNetWorth(final)).toBe(17000);
  expect(selectBudgetUsage(final, 'budget:7').consumed).toBe(2000);
  expect(selectRecordById(reserved, 'transactions', 'transaction:5')?.amount).toBe(1000);
  expect(selectGoalMovements(final, 'goal:8')).toEqual(selectGoalMovements(reserved, 'goal:8'));
});
