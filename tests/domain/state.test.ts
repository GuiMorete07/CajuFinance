import {
  allocateEntityId, calculateBudgetUsage, calculateGoalProgress, calculateNetWorth, createAccount, createBudget,
  createCard, createFinancialCollections, createGoal, createGoalMovement, deleteFinancialRecord, localDate,
  Transaction, validateFinancialState, validateProposedState, type FinancialCollections,
} from '../../src/domain';
import { expectDomainError } from './expect-domain-error';

const today = localDate('2026-01-05');
const createdAt = '2026-01-02T10:00:00Z';
const metadata = { createdAt, updatedAt: createdAt };
const account = createAccount({ id: 'account:1', name: 'Conta', openingBalance: 100, openingDate: '2026-01-02', ...metadata });
const second = createAccount({ ...account, id: 'account:2', openingBalance: 0 });
const card = createCard({ id: 'card:3', name: 'Cartão', accountId: account.id, ...metadata });
const goal = createGoal({ id: 'goal:4', name: 'Meta', targetAmount: 100, ...metadata });
const budget = createBudget({ id: 'budget:5', categoryId: 'cat:food', period: '2026-01', limit: 100, ...metadata });
const income = Transaction.create({
  id: 'transaction:6', source: { kind: 'account', id: account.id },
  amount: 100, type: 'income', categoryId: 'cat:salary', date: '2026-01-02', ...metadata,
}).toData();
const purchase = Transaction.create({
  ...income, id: 'transaction:7', source: { kind: 'card', id: card.id },
  amount: 50, type: 'expense', categoryId: 'cat:food',
}).toData();
const reserve = createGoalMovement({
  id: 'goal-movement:8', accountId: account.id, goalId: goal.id,
  amount: 120, kind: 'contribution', date: '2026-01-03', createdAt,
});

function state(changes: Partial<FinancialCollections> = {}) {
  return createFinancialCollections({
    accounts: [account, second], cards: [card], goals: [goal], budgets: [budget],
    transactions: [income, purchase], goalMovements: [reserve], ...changes,
  });
}

describe('consistência global', () => {
  test('reconstrói estado serializado, aceita movimento histórico e integra os indicadores', () => {
    const original = state();
    const result = validateFinancialState(JSON.parse(JSON.stringify(original)), today);
    expect(result).toEqual(original);
    expect(result).not.toBe(original);
    expect(Object.isFrozen(result.goalMovements[0])).toBe(true);
    expect(Object.isFrozen(result.transactions[1].source)).toBe(true);
    expect(calculateNetWorth(result)).toBe(150);
    expect(calculateBudgetUsage(budget, result).consumed).toBe(50);
    expect(calculateGoalProgress(goal, result)).toMatchObject({ accumulated: 120, completed: true });
  });

  test('rejeita coleções inválidas, esparsas ou com acessores sem invocar getters', () => {
    const current = state();
    const getter = jest.fn(() => account);
    const accessor = Object.defineProperty([account], 0, { get: getter });
    for (const accounts of [null, new Array(1), accessor]) {
      expectDomainError(() => validateFinancialState({ ...current, accounts }, today), 'INVALID_DATA', 'accounts');
    }
    expect(getter).not.toHaveBeenCalled();
  });

  test.each([
    ['cards', [], 'MISSING_REFERENCE', 'source.id'],
    ['accounts', [second], 'MISSING_REFERENCE', 'accountId'],
    ['goals', [], 'MISSING_REFERENCE', 'goalId'],
    ['accounts', [account, account], 'DUPLICATE_ID', 'id'],
    ['budgets', [budget, { ...budget, id: 'budget:10' }], 'DUPLICATE_BUDGET_PERIOD', 'period'],
    ['accounts', [{ ...account, openingBalance: 0.5 }], 'INVALID_DATA', 'openingBalance'],
    ['transactions', [{ ...purchase, categoryId: 'cat:salary' }], 'INCOMPATIBLE_CATEGORY', 'categoryId'],
    ['transactions', [{ ...income, date: '2026-01-06' }], 'TRANSACTION_DATE_OUT_OF_RANGE', 'date'],
    ['goalMovements', [{ ...reserve, date: '2026-01-01' }], 'GOAL_MOVEMENT_DATE_OUT_OF_RANGE', 'date'],
    ['goalMovements', [{ ...reserve, date: '2026-01-06' }], 'GOAL_MOVEMENT_DATE_OUT_OF_RANGE', 'date'],
    ['goalMovements', [{ ...reserve, kind: 'withdrawal' }], 'NEGATIVE_GOAL_RESERVE', 'amount'],
    ['goalMovements', [{ ...reserve, amount: 151 }], 'UNCOVERED_ACCOUNT_RESERVE', 'accountId'],
  ] as const)('rejeita estado inválido em %s (%j)', (collection, records, code, field) => {
    expectDomainError(() => validateFinancialState({ ...state(), [collection]: records }, today), code, field);
  });

  test('preserva cancelamento consolidado sem converter saldos individuais cedo', () => {
    const max = Number.MAX_SAFE_INTEGER;
    const accounts = [
      createAccount({ ...account, openingBalance: max }),
      createAccount({ ...second, openingBalance: -max }),
    ];
    const transactions = [income, Transaction.create({ ...purchase, source: { kind: 'account', id: second.id }, amount: 100 }).toData()];
    const input = state({ accounts, transactions });
    expect(calculateNetWorth(validateFinancialState(input, today))).toBe(0);
    expect(calculateNetWorth(validateFinancialState({ ...input, accounts: [...accounts].reverse(), transactions: [...transactions].reverse() }, today))).toBe(0);
  });
});

describe('transições e exclusões', () => {
  test('valida mudança de categoria e conta e atualiza consumo e patrimônio', () => {
    const current = state();
    const edited = Transaction.create({ ...purchase, source: { kind: 'account', id: second.id }, categoryId: 'cat:health' }).toData();
    const next = validateProposedState(current, { ...current, transactions: [income, edited] }, today);
    expect(calculateBudgetUsage(budget, next).consumed).toBe(0);
    expect(calculateNetWorth(next)).toBe(150);
    expect(current.transactions[1]).toBe(purchase);
  });

  test('rejeita despesa nova, exclusão de receita, mudança de conta da receita e redução do saldo inicial', () => {
    const current = state();
    const extra = Transaction.create({ ...purchase, id: 'transaction:10', amount: 31 }).toData();
    const moved = Transaction.create({ ...income, source: { kind: 'account', id: second.id } }).toData();
    const reduced = createAccount({ ...account, openingBalance: 69 });
    for (const proposed of [
      { ...current, transactions: [...current.transactions, extra] },
      { ...current, transactions: [moved, purchase] },
      { ...current, accounts: [reduced, second] },
    ]) {
      expectDomainError(() => validateProposedState(current, proposed, today), 'UNCOVERED_ACCOUNT_RESERVE', 'accountId');
    }
    expectDomainError(() => deleteFinancialRecord(current, 'transactions', income.id, today), 'UNCOVERED_ACCOUNT_RESERVE', 'accountId');
    expect(current).toEqual(state());
  });

  test('protege o vínculo de cartão com compras, inclusive com tentativa de remoção conjunta', () => {
    const current = state();
    const changed = createCard({ ...card, accountId: second.id });
    expectDomainError(
      () => validateProposedState(current, { ...current, cards: [changed], transactions: [income] }, today),
      'CARD_ACCOUNT_CHANGE_BLOCKED', 'accountId',
    );
  });

  test('bloqueia exclusão de conta por cada vínculo e cartão por compra', () => {
    for (const current of [
      state({ transactions: [], goalMovements: [] }),
      state({ cards: [], transactions: [income], goalMovements: [] }),
      state({ cards: [], transactions: [], accounts: [createAccount({ ...account, openingBalance: 120 })] }),
    ]) {
      expectDomainError(() => deleteFinancialRecord(current, 'accounts', account.id, today), 'RECORD_IN_USE', 'accountId');
    }
    expectDomainError(() => deleteFinancialRecord(state(), 'cards', card.id, today), 'RECORD_IN_USE', 'cardId');
  });

  test('bloqueia reserva ativa e alteração ou remoção isolada de movimentos', () => {
    const release = createGoalMovement({ ...reserve, id: 'goal-movement:9', kind: 'withdrawal' });
    const current = state({ goalMovements: [release, reserve] });
    expect(calculateGoalProgress(goal, current).accumulated).toBe(0);
    expectDomainError(() => deleteFinancialRecord(state(), 'goals', goal.id, today), 'RECORD_IN_USE', 'goalId');
    expectDomainError(() => deleteFinancialRecord(current, 'goalMovements', reserve.id, today), 'IMMUTABLE_GOAL_MOVEMENT', 'id');
    for (const change of [
      { accountId: second.id }, { goalId: 'goal:99' }, { amount: 121 },
      { kind: 'withdrawal' }, { date: today }, { createdAt: '2026-01-02T11:00:00Z' },
    ] as const) {
      expectDomainError(() => validateProposedState(current, {
        ...current, goalMovements: [createGoalMovement({ ...reserve, ...change }), release],
      }, today), 'IMMUTABLE_GOAL_MOVEMENT', 'id');
    }
  });

  test('exclui apenas a meta e seu histórico quando a reserva zera em todas as contas', () => {
    const funded = createAccount({ ...second, openingBalance: 120 });
    const otherGoal = createGoal({ ...goal, id: 'goal:9' });
    const otherReserve = createGoalMovement({ ...reserve, id: 'goal-movement:10', goalId: otherGoal.id, amount: 10 });
    const release = createGoalMovement({ ...reserve, id: 'goal-movement:11', kind: 'withdrawal' });
    const secondReserve = createGoalMovement({ ...reserve, id: 'goal-movement:12', accountId: funded.id });
    const secondRelease = createGoalMovement({ ...secondReserve, id: 'goal-movement:13', kind: 'withdrawal' });
    const partial = state({
      accounts: [account, funded], goals: [goal, otherGoal],
      goalMovements: [reserve, release, secondReserve, otherReserve],
    });
    expectDomainError(() => deleteFinancialRecord(partial, 'goals', goal.id, today), 'RECORD_IN_USE', 'goalId');
    expectDomainError(() => validateProposedState(partial, {
      ...partial, goals: [otherGoal], goalMovements: [otherReserve],
    }, today), 'RECORD_IN_USE', 'goalId');

    const current = state({ ...partial, goalMovements: [...partial.goalMovements, secondRelease] });
    expectDomainError(() => validateProposedState(current, {
      ...current, goals: [otherGoal],
    }, today), 'MISSING_REFERENCE', 'goalId');
    expectDomainError(() => validateProposedState(current, {
      ...current, goals: [otherGoal], goalMovements: [],
    }, today), 'IMMUTABLE_GOAL_MOVEMENT', 'id');
    const deleted = deleteFinancialRecord(current, 'goals', goal.id, today);
    expect(deleted).toEqual({ ...current, goals: [otherGoal], goalMovements: [otherReserve] });
    expect(calculateNetWorth(deleted)).toBe(calculateNetWorth(current));
  });

  test('permite exclusões sem dependências e preserva registros em outras coleções', () => {
    const current = state();
    const noBudget = deleteFinancialRecord(current, 'budgets', budget.id, today);
    expect(noBudget.budgets).toEqual([]);
    expect(noBudget.transactions).toEqual(current.transactions);
    const noPurchase = deleteFinancialRecord(noBudget, 'transactions', purchase.id, today);
    const noCard = deleteFinancialRecord(noPurchase, 'cards', card.id, today);
    const noSecond = deleteFinancialRecord(noCard, 'accounts', second.id, today);
    expect(noSecond.accounts).toEqual([account]);
    expect(noSecond.goalMovements).toEqual([reserve]);
    expect(deleteFinancialRecord(state({ goalMovements: [] }), 'goals', goal.id, today).goals).toEqual([]);
    expectDomainError(() => deleteFinancialRecord(current, 'accounts', 'account:99', today), 'MISSING_REFERENCE', 'id');
  });

  test('autoriza movimento compensatório novo na data atual e bloqueia inclusão retroativa', () => {
    const current = state();
    const release = createGoalMovement({
      ...reserve, id: allocateEntityId('goal-movement', 8).id, amount: 20, kind: 'withdrawal', date: today,
    });
    const deposit = createGoalMovement({ ...release, id: 'goal-movement:10', kind: 'contribution', amount: 45 });
    const proposed = { ...current, goalMovements: [deposit, release, reserve] };
    expect(calculateGoalProgress(goal, validateProposedState(current, proposed, today)).accumulated).toBe(145);
    expectDomainError(() => validateProposedState(current, {
      ...current, goalMovements: [reserve, { ...release, date: reserve.date }],
    }, today), 'GOAL_MOVEMENT_DATE_OUT_OF_RANGE', 'date');
  });
});
