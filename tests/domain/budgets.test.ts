import {
  calculateBudgetUsage, createAccount, createBudget, createCard, createFinancialCollections,
  createGoal, createGoalMovement, Transaction, validateBudget,
} from '../../src/domain';
import { expectDomainError } from './expect-domain-error';

const createdAt = '2024-01-01T10:00:00Z';
const metadata = { createdAt, updatedAt: createdAt };
const budget = createBudget({ id: 'budget:1', categoryId: 'cat:food', period: '2024-02', limit: 1000, ...metadata });
const account = createAccount({ id: 'account:2', name: 'Conta', openingDate: '2024-01-01', openingBalance: 800, ...metadata });
const card = createCard({ id: 'card:3', accountId: account.id, name: 'Cartão', ...metadata });

const template = {
  id: 'transaction:4', type: 'expense', categoryId: 'cat:food', amount: 1,
  date: '2024-02-01', source: { kind: 'account', id: account.id }, ...metadata,
};

describe('validação de orçamento mensal', () => {
  const collections = { budgets: Object.freeze([budget]) };

  test('rejeita duplicidade de categoria e mês em outro ID, inclusive em edição', () => {
    const other = createBudget({ ...budget, id: 'budget:11', period: '2024-03' });
    expectDomainError(() => validateBudget({ ...budget, id: other.id }, { budgets: [budget, other] }), 'DUPLICATE_BUDGET_PERIOD', 'period');
    expectDomainError(() => validateBudget({ ...budget, id: 'budget:12' }, collections), 'DUPLICATE_BUDGET_PERIOD', 'period');
  });

  test('permite editar o próprio orçamento, repetir categoria em outro mês e usar outra categoria no mês', () => {
    const edited = validateBudget({ ...budget, limit: 2000 }, collections);
    expect(edited).toEqual({ ...budget, limit: 2000 });
    expect(Object.isFrozen(edited)).toBe(true);
    expect(validateBudget({ ...budget, id: 'budget:11', period: '2024-03' }, collections).period).toBe('2024-03');
    expect(validateBudget({ ...budget, id: 'budget:11', categoryId: 'cat:health' }, collections).categoryId).toBe('cat:health');
    expect(collections.budgets[0].limit).toBe(1000);
  });

  test.each([
    [{ categoryId: 'cat:unknown' }, 'INVALID_DATA', 'categoryId'],
    [{ categoryId: 'cat:salary' }, 'INCOMPATIBLE_CATEGORY', 'categoryId'],
    [{ period: '2024-2' }, 'INVALID_DATA', 'period'],
    [{ period: '2024-13' }, 'INVALID_DATA', 'period'],
    [{ limit: 0 }, 'NON_POSITIVE_AMOUNT', 'limit'],
    [{ limit: -1 }, 'NON_POSITIVE_AMOUNT', 'limit'],
    [{ limit: Number.MAX_SAFE_INTEGER + 1 }, 'INVALID_DATA', 'limit'],
  ] as const)('rejeita orçamento inválido %j', (change, code, field) => {
    expectDomainError(() => validateBudget({ ...budget, ...change }, collections), code, field);
  });
});

describe('consumo mensal', () => {
  test('orçamento sem despesas mantém limite integral', () => {
    expect(calculateBudgetUsage(budget, { transactions: [] })).toEqual({
      limit: 1000, consumed: 0, remaining: 1000, exceeded: 0, utilizationPercent: 0,
    });
  });

  test.each([
    [250, 750, 0, 25], [1000, 0, 0, 100], [1250, 0, 250, 125],
  ])('calcula consumo de %d centavos', (amount, remaining, exceeded, utilizationPercent) => {
    const transaction = Transaction.create({ ...template, amount }).toData();
    const usage = calculateBudgetUsage(budget, { transactions: [transaction] });
    expect(usage).toEqual({ limit: 1000, consumed: amount, remaining, exceeded, utilizationPercent });
    expect(Object.isFrozen(usage)).toBe(true);
  });

  test('inclui o primeiro e último dia de fevereiro bissexto e conta compra uma vez', () => {
    const goal = createGoal({ id: 'goal:11', name: 'Meta', targetAmount: 500, ...metadata });
    const transactions = [
      Transaction.create({ ...template, amount: 100 }).toData(),
      Transaction.create({ ...template, id: 'transaction:5', date: '2024-02-29', amount: 200, source: { kind: 'card', id: card.id } }).toData(),
      Transaction.create({ ...template, id: 'transaction:6', date: '2024-01-31' }).toData(),
      Transaction.create({ ...template, id: 'transaction:7', date: '2024-03-01' }).toData(),
      Transaction.create({ ...template, id: 'transaction:8', date: '2023-02-01' }).toData(),
      Transaction.create({ ...template, id: 'transaction:9', categoryId: 'cat:health' }).toData(),
      Transaction.create({ ...template, id: 'transaction:10', type: 'income', categoryId: 'cat:salary' }).toData(),
    ];
    const data = createFinancialCollections({
      accounts: [account], cards: [card], transactions, budgets: [budget], goals: [goal],
      goalMovements: [createGoalMovement({
        id: 'goal-movement:12', accountId: account.id, goalId: goal.id,
        amount: 50, kind: 'contribution', date: '2024-02-01', createdAt,
      })],
    });
    expect(calculateBudgetUsage(budget, data).consumed).toBe(300);
    expect(calculateBudgetUsage(budget, { transactions: [...transactions].reverse() }).consumed).toBe(300);
    expect(data.transactions).toEqual(transactions);
  });

  test('mantém percentual fracionário sem arredondamento de apresentação', () => {
    const usage = calculateBudgetUsage(
      createBudget({ ...budget, limit: 3 }),
      { transactions: [Transaction.create(template).toData()] },
    );
    expect(usage.utilizationPercent).toBeCloseTo(100 / 3, 12);
  });

  test('usa o centavo exato para determinar restante e excesso perto do limite seguro', () => {
    const max = Number.MAX_SAFE_INTEGER;
    const maxBudget = createBudget({ ...budget, limit: max });
    const below = calculateBudgetUsage(maxBudget, { transactions: [Transaction.create({ ...template, amount: max - 1 }).toData()] });
    const oneLess = createBudget({ ...budget, limit: max - 1 });
    const atMax = Transaction.create({ ...template, amount: max }).toData();
    const above = calculateBudgetUsage(oneLess, { transactions: [atMax] });
    expect(below).toMatchObject({ remaining: 1, exceeded: 0 });
    expect(above).toMatchObject({ remaining: 0, exceeded: 1 });
    expect(calculateBudgetUsage(maxBudget, { transactions: [atMax] }).utilizationPercent).toBe(100);
    expect(calculateBudgetUsage(createBudget({ ...budget, limit: 1 }), { transactions: [atMax] }).utilizationPercent)
      .toBe(Number(BigInt(max) * 100n));
  });

  test('rejeita consumo monetário fora da faixa segura', () => {
    const atMax = Transaction.create({ ...template, amount: Number.MAX_SAFE_INTEGER }).toData();
    const extra = Transaction.create({ ...template, id: 'transaction:5' }).toData();
    expectDomainError(() => calculateBudgetUsage(budget, { transactions: [atMax, extra] }), 'MONEY_OVERFLOW', 'amount');
  });
});
