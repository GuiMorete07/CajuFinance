import {
  assertAccountReserveCoverage, calculateAccountBalance, calculateAccountExpenses, calculateAccountIncome,
  calculateAccountReserve, calculateAvailableBalance, calculateBudgetUsage, calculateGoalProgress,
  calculateGoalReserve, calculateNetWorth, createAccount, createBudget, createFinancialCollections,
  createGoalMovement, localDate, Transaction, validateGoal, validateGoalMovement, type FinancialCollections,
} from '../../src/domain';
import { expectDomainError } from './expect-domain-error';

const today = localDate('2026-01-05');
const createdAt = '2026-01-02T10:00:00Z';
const metadata = { createdAt, updatedAt: createdAt };
const account = createAccount({
  id: 'account:1', name: 'Conta', openingBalance: 1000, openingDate: '2026-01-02', ...metadata,
});
const other = createAccount({ ...account, id: 'account:2' });
const goal = validateGoal({ id: 'goal:3', name: ' Meta ', targetAmount: 500, dueDate: '2026-01-03', ...metadata });
const otherGoal = validateGoal({ ...goal, id: 'goal:4' });
const input = {
  id: 'goal-movement:5', accountId: account.id, goalId: goal.id, kind: 'contribution',
  amount: 300, date: today, createdAt,
};
const contributed = createGoalMovement(input);

function records(changes: Partial<FinancialCollections> = {}): FinancialCollections {
  return createFinancialCollections({
    accounts: [account, other], cards: [], transactions: [], budgets: [], goals: [goal, otherGoal],
    goalMovements: [], ...changes,
  });
}

test('valida meta e calcula progresso vazio, parcial, atingido e ultrapassado', () => {
  expect(goal.name).toBe('Meta');
  expect(Object.isFrozen(goal)).toBe(true);
  expectDomainError(() => validateGoal({ ...goal, targetAmount: 0 }), 'NON_POSITIVE_AMOUNT', 'targetAmount');
  expectDomainError(() => validateGoal({ ...goal, dueDate: '2026-02-29' }), 'INVALID_DATA', 'dueDate');
  for (const [amount, remaining, utilizationPercent, completed] of [
    [0, 500, 0, false], [300, 200, 60, false], [500, 0, 100, true], [750, 0, 150, true],
  ] as const) {
    const goalMovements = amount ? [createGoalMovement({ ...input, amount })] : [];
    const progress = calculateGoalProgress(goal, records({ goalMovements }));
    expect(progress).toEqual({ accumulated: amount, remaining, utilizationPercent, completed });
    expect(Object.isFrozen(progress)).toBe(true);
  }
});

test('soma várias contas e reabre a meta por retirada ou novo objetivo', () => {
  const another = createGoalMovement({ ...input, id: 'goal-movement:6', accountId: other.id });
  const data = records({ goalMovements: [contributed, another] });
  expect(calculateGoalProgress(goal, data).completed).toBe(true);
  expect(calculateGoalProgress(validateGoal({ ...goal, targetAmount: 700 }), data).completed).toBe(false);
  const withdrawal = validateGoalMovement({ ...input, id: 'goal-movement:7', kind: 'withdrawal', amount: 150 }, data, today);
  expect(calculateGoalProgress(goal, records({ goalMovements: [withdrawal, another, contributed] })))
    .toMatchObject({ accumulated: 450, completed: false });
  expect(data.goalMovements).toEqual([contributed, another]);
});

test('usa todas as metas no disponível e limita a retirada ao par conta e meta', () => {
  const otherReserve = createGoalMovement({ ...input, id: 'goal-movement:6', goalId: otherGoal.id, amount: 400 });
  const data = records({ goalMovements: [contributed, otherReserve] });
  expect(calculateGoalReserve(data, account.id, goal.id)).toBe(300);
  expect(calculateGoalReserve(data, other.id, goal.id)).toBe(0);
  expect(calculateAccountReserve(data, account.id)).toBe(700);
  expect(calculateAvailableBalance(data, account.id)).toBe(300);
  expect(() => assertAccountReserveCoverage(data, account.id)).not.toThrow();
  const proposed = { ...input, id: 'goal-movement:7' };
  expect(validateGoalMovement(proposed, data, today).amount).toBe(300);
  expectDomainError(() => validateGoalMovement({ ...proposed, amount: 301 }, data, today), 'INSUFFICIENT_AVAILABLE_BALANCE', 'amount');
  expectDomainError(() => validateGoalMovement({ ...proposed, kind: 'withdrawal', amount: 301 }, data, today), 'INSUFFICIENT_GOAL_RESERVE', 'amount');
  expectDomainError(() => validateGoalMovement({ ...proposed, kind: 'withdrawal', accountId: other.id }, data, today), 'INSUFFICIENT_GOAL_RESERVE', 'amount');
  expectDomainError(() => validateGoalMovement(input, data, today), 'DUPLICATE_ID', 'id');
});

test('permite saldo negativo sem reserva, detecta falta de cobertura e permite liberar a reserva inteira', () => {
  const negative = createAccount({ ...account, openingBalance: -50 });
  const data = records({ accounts: [negative] });
  expect(calculateAvailableBalance(data, account.id)).toBe(-50);
  expect(() => assertAccountReserveCoverage(data, account.id)).not.toThrow();
  const uncovered = records({ ...data, goalMovements: [contributed] });
  expectDomainError(() => assertAccountReserveCoverage(uncovered, account.id), 'UNCOVERED_ACCOUNT_RESERVE', 'accountId');
  const release = { ...input, id: 'goal-movement:7', kind: 'withdrawal' };
  expectDomainError(() => validateGoalMovement({ ...release, amount: 299 }, uncovered, today), 'UNCOVERED_ACCOUNT_RESERVE', 'accountId');
  expect(validateGoalMovement(release, uncovered, today).amount).toBe(300);
});

test('rejeita reserva líquida negativa mesmo com outra meta ou conta em superávit', () => {
  const withdrawal = createGoalMovement({ ...input, id: 'goal-movement:6', kind: 'withdrawal', amount: 1 });
  const offset = createGoalMovement({ ...input, id: 'goal-movement:7', accountId: other.id });
  const data = records({ goalMovements: [withdrawal, offset] });
  expectDomainError(() => calculateGoalProgress(goal, data), 'NEGATIVE_GOAL_RESERVE', 'amount');
  expectDomainError(() => calculateAccountReserve(data, account.id), 'NEGATIVE_GOAL_RESERVE', 'amount');
});

test('valida referências, tipo, valor positivo e data civil atual a partir da data-base', () => {
  const data = records();
  expect(validateGoalMovement(input, data, today)).toEqual(contributed);
  expectDomainError(() => validateGoalMovement({ ...input, accountId: 'account:99' }, data, today), 'MISSING_REFERENCE', 'accountId');
  expectDomainError(() => validateGoalMovement({ ...input, goalId: 'goal:99' }, data, today), 'MISSING_REFERENCE', 'goalId');
  expectDomainError(() => validateGoalMovement({ ...input, kind: 'transfer' }, data, today), 'INVALID_DATA', 'kind');
  expectDomainError(() => validateGoalMovement({ ...input, amount: 0 }, data, today), 'NON_POSITIVE_AMOUNT', 'amount');
  expectDomainError(() => validateGoalMovement({ ...input, date: '2026-01-04' }, data, today), 'GOAL_MOVEMENT_DATE_OUT_OF_RANGE', 'date');
  const early = localDate('2026-01-01');
  expectDomainError(() => validateGoalMovement({ ...input, date: early }, data, early), 'GOAL_MOVEMENT_DATE_OUT_OF_RANGE', 'date');
  const base = account.openingDate;
  expect(validateGoalMovement({ ...input, date: base }, data, base).date).toBe(base);
});

test('preserva centavos exatos nos limites, inclusive com saldo intermediário fora da faixa', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const funded = createAccount({ ...account, openingBalance: max });
  const income = Transaction.create({
    id: 'transaction:9', source: { kind: 'account', id: account.id }, categoryId: 'cat:salary',
    date: today, amount: 2, type: 'income', ...metadata,
  }).toData();
  const full = createGoalMovement({ ...input, amount: max });
  const extra = createGoalMovement({ ...input, id: 'goal-movement:6', amount: 2 });
  const cancel = createGoalMovement({ ...extra, id: 'goal-movement:7', kind: 'withdrawal' });
  const overflowing = records({ accounts: [funded], transactions: [income], goalMovements: [full, extra] });
  expect(calculateAvailableBalance(overflowing, account.id)).toBe(0);
  expect(() => assertAccountReserveCoverage(overflowing, account.id)).not.toThrow();
  expectDomainError(() => calculateAccountReserve(overflowing, account.id), 'MONEY_OVERFLOW', 'amount');
  expectDomainError(() => calculateGoalProgress(goal, overflowing), 'MONEY_OVERFLOW', 'amount');
  const data = records({ ...overflowing, goalMovements: [extra, cancel, full] });
  expect(calculateAccountReserve(data, account.id)).toBe(max);
  expect(calculateAvailableBalance(data, account.id)).toBe(2);
  const nearTarget = validateGoal({ ...goal, targetAmount: max });
  const below = records({ goalMovements: [createGoalMovement({ ...input, amount: max - 1 })] });
  expect(calculateGoalProgress(nearTarget, below)).toMatchObject({ remaining: 1, completed: false });
  expect(calculateGoalProgress(nearTarget, data)).toMatchObject({ remaining: 0, completed: true, utilizationPercent: 100 });
});

test('movimentos preservam saldo total, patrimônio, receitas, despesas e orçamento', () => {
  const transaction = Transaction.create({
    id: 'transaction:9', source: { kind: 'account', id: account.id }, categoryId: 'cat:food',
    date: today, amount: 50, type: 'expense', ...metadata,
  }).toData();
  const budget = createBudget({ id: 'budget:10', categoryId: 'cat:food', period: '2026-01', limit: 100, ...metadata });
  const initial = records({ transactions: [transaction] });
  const withdrawal = createGoalMovement({ ...input, id: 'goal-movement:6', kind: 'withdrawal', amount: 25 });
  const withReserve = records({ ...initial, goalMovements: [contributed, withdrawal] });
  expect(calculateAccountBalance(withReserve, account.id)).toBe(calculateAccountBalance(initial, account.id));
  expect(calculateNetWorth(withReserve)).toBe(calculateNetWorth(initial));
  expect(calculateAccountIncome(withReserve, account.id)).toBe(calculateAccountIncome(initial, account.id));
  expect(calculateAccountExpenses(withReserve, account.id)).toBe(calculateAccountExpenses(initial, account.id));
  expect(calculateBudgetUsage(budget, withReserve)).toEqual(calculateBudgetUsage(budget, initial));
});
