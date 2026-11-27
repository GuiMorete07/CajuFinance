import { categories, localDate, moneyFromCents, utcTimestamp, yearMonth, type TransactionFilters } from '@/domain';
import { prepareFinancialOperation, type FinancialCommand } from '@/state/financial-actions';
import { financialReducer } from '@/state/financial-reducer';
import * as select from '@/state/financial-selectors';
import { initialFinancialState, type FinancialState } from '@/state/financial-state';

const time = { today: localDate('2026-11-27'), timestamp: utcTimestamp('2026-11-28T01:00:00Z', 'timestamp') };
const november = yearMonth('2026-11');
const october = localDate('2026-10-01');
const cents = moneyFromCents;
const account = {
  type: 'create', kind: 'account',
  input: { name: 'Carteira', openingBalance: cents(1000), openingDate: october },
} as const;
const purchase = {
  type: 'create', kind: 'transaction', input: {
    type: 'expense', amount: cents(300), categoryId: 'cat:food', date: time.today,
    source: { kind: 'card', id: 'card:2' },
  },
} as const;

function apply(state: FinancialState, command: FinancialCommand): FinancialState {
  const result = prepareFinancialOperation(state, command, time);
  if (result.status === 'rejected') throw result.error;
  return financialReducer(state, result.action);
}

function scenario(): FinancialState {
  let state = apply(initialFinancialState, account);
  state = apply(state, { type: 'create', kind: 'card', input: { name: 'Cartão', accountId: 'account:1' } });
  state = apply(state, { type: 'create', kind: 'account', input: { ...account.input, openingBalance: cents(500) } });
  state = apply(state, { type: 'create', kind: 'budget', input: { period: november, categoryId: 'cat:food', limit: cents(200) } });
  state = apply(state, { type: 'create', kind: 'goal', input: { name: 'Reserva', targetAmount: cents(400) } });
  state = apply(state, {
    type: 'create', kind: 'transaction', input: {
      type: 'income', amount: cents(200), categoryId: 'cat:salary', date: time.today,
      source: { kind: 'account', id: 'account:3' },
    },
  });
  state = apply(state, purchase);
  return apply(state, { ...purchase, input: { ...purchase.input, date: october, amount: cents(50) } });
}

const filterDate = localDate('2026-11-15');
const filterCases: ReadonlyArray<{
  criterion: keyof TransactionFilters;
  filters: TransactionFilters;
  excluded: Extract<FinancialCommand, { type: 'create'; kind: 'transaction' }>['input'];
}> = [
  {
    criterion: 'from', filters: { from: filterDate, to: filterDate, cardId: 'card:3' },
    excluded: { ...purchase.input, date: october, source: { kind: 'card', id: 'card:3' } },
  },
  {
    criterion: 'to', filters: { from: filterDate, to: filterDate, cardId: 'card:3' },
    excluded: { ...purchase.input, date: time.today, source: { kind: 'card', id: 'card:3' } },
  },
  {
    criterion: 'type', filters: { type: 'expense', accountId: 'account:1' },
    excluded: { ...purchase.input, type: 'income', categoryId: 'cat:salary', date: filterDate, source: { kind: 'account', id: 'account:1' } },
  },
  {
    criterion: 'categoryId', filters: { categoryId: 'cat:food', cardId: 'card:3' },
    excluded: { ...purchase.input, categoryId: 'cat:transport', date: filterDate, source: { kind: 'card', id: 'card:3' } },
  },
  {
    criterion: 'accountId', filters: { accountId: 'account:1', categoryId: 'cat:food' },
    excluded: { ...purchase.input, date: filterDate, source: { kind: 'card', id: 'card:5' } },
  },
  {
    criterion: 'cardId', filters: { cardId: 'card:3', accountId: 'account:1', categoryId: 'cat:food' },
    excluded: { ...purchase.input, date: filterDate, source: { kind: 'card', id: 'card:4' } },
  },
];

function filterScenario(): FinancialState {
  let state = apply(initialFinancialState, account);
  state = apply(state, account);
  state = apply(state, { type: 'create', kind: 'card', input: { name: 'Principal', accountId: 'account:1' } });
  state = apply(state, { type: 'create', kind: 'card', input: { name: 'Alternativo', accountId: 'account:1' } });
  state = apply(state, { type: 'create', kind: 'card', input: { name: 'Segunda conta', accountId: 'account:2' } });
  return apply(state, { ...purchase, input: { ...purchase.input, date: filterDate, source: { kind: 'card', id: 'card:3' } } });
}

test.each(filterCases)('isola $criterion no filtro de transações', ({ criterion, filters, excluded }) => {
  const state = apply(filterScenario(), { ...purchase, input: { ...excluded, amount: cents(70) } });
  const criteria = Object.freeze({ ...filters });
  const { [criterion]: omitted, ...remaining } = criteria;
  expect(omitted).toBeDefined();

  const selected = select.selectTransactions(state, criteria);
  expect(selected.map(({ id }) => id)).toEqual(['transaction:6']);
  expect(select.selectTransactions(state, remaining).map(({ id }) => id)).toEqual(['transaction:6', 'transaction:7']);
  const { type = 'expense', ...totalFilters } = criteria;
  expect(select.selectTransactionTotal(state, type, totalFilters)).toBe(300);
  expect(select.selectTransactionTotal(state, type, remaining)).toBe(criterion === 'type' ? 300 : 370);
  expect(criteria).toEqual(filters);
});

test('cruza filtros e mantém a mesma compra no total e na conta efetiva', () => {
  const state = apply(filterScenario(), {
    ...purchase, input: { ...purchase.input, date: filterDate, source: { kind: 'card', id: 'card:5' } },
  });
  const filters = Object.freeze({
    from: filterDate, to: filterDate, accountId: 'account:1', cardId: 'card:3', categoryId: 'cat:food', type: 'income',
  } as const);
  const selected = select.selectTransactions(state, { ...filters, type: 'expense' });
  expect(selected.map(({ id }) => id)).toEqual(['transaction:6']);
  expect(select.selectTransactionAccount(state, 'transaction:6').id).toBe('account:1');
  expect(select.selectAccountExpenses(state, 'account:1')).toBe(300);
  expect(select.selectAccountBalance(state, 'account:1')).toBe(700);
  expect(select.selectTransactionTotal(state, 'expense', filters)).toBe(300);
  expect(select.selectTransactionTotal(state, 'expense', filters)).toBe(selected[0].amount);
  expect(filters).toEqual({
    from: filterDate, to: filterDate, accountId: 'account:1', cardId: 'card:3', categoryId: 'cat:food', type: 'income',
  });
  const noMatch = { ...filters, accountId: 'account:2' } as const;
  expect(select.selectTransactions(state, { ...noMatch, type: 'expense' })).toEqual([]);
  expect(select.selectTransactionTotal(state, 'expense', noMatch)).toBe(0);
});

test('distingue coleções vazias, registros ausentes, catálogo e totais zero', () => {
  const state = initialFinancialState;
  for (const key of ['accounts', 'cards', 'transactions', 'budgets', 'goals', 'goalMovements'] as const) {
    expect(select.selectRecords(state, key)).toEqual([]);
  }
  expect(select.selectCategories()).toBe(categories);
  expect(Object.isFrozen(select.selectCategories())).toBe(true);
  expect(select.selectCategoryById('cat:food')).toMatchObject({ id: 'cat:food', type: 'expense' });
  expect(select.selectCategoryById('cat:unknown')).toBeUndefined();
  expect(select.selectRecordById(state, 'accounts', 'account:1')).toBeUndefined();
  expect(select.selectBudgetByCategoryAndPeriod(state, 'cat:food', november)).toBeUndefined();
  expect(select.selectTransactions(state)).toEqual([]);
  expect(select.selectNetWorth(state)).toBe(0);
  expect(select.selectTransactionTotal(state, 'income')).toBe(0);
  expect(select.selectTransactionTotal(state, 'expense')).toBe(0);
});

test('consulta todas as coleções por ID e resolve vínculos diretos e por cartão', () => {
  const state = apply(scenario(), {
    type: 'record-movement', input: { kind: 'contribution', accountId: 'account:1', goalId: 'goal:5', amount: cents(100) },
  });
  const { accounts, cards, transactions, budgets, goals, goalMovements } = state.collections;
  for (const key of ['accounts', 'cards', 'transactions', 'budgets', 'goals', 'goalMovements'] as const) {
    expect(select.selectRecords(state, key)).toBe(state.collections[key]);
    expect(Object.isFrozen(select.selectRecords(state, key))).toBe(true);
  }
  expect(select.selectRecordById(state, 'accounts', 'account:1')).toBe(accounts[0]);
  expect(select.selectRecordById(state, 'cards', 'card:2')).toBe(cards[0]);
  expect(select.selectRecordById(state, 'transactions', 'transaction:7')).toBe(transactions[1]);
  expect(select.selectRecordById(state, 'budgets', 'budget:4')).toBe(budgets[0]);
  expect(select.selectRecordById(state, 'goals', 'goal:5')).toBe(goals[0]);
  expect(select.selectRecordById(state, 'goalMovements', 'goal-movement:9')).toBe(goalMovements[0]);
  expect(select.selectCardAccount(state, 'card:2')).toBe(accounts[0]);
  expect(select.selectTransactionAccount(state, 'transaction:7')).toBe(accounts[0]);
  expect(select.selectTransactionAccount(state, 'transaction:6')).toBe(accounts[1]);
  expect(select.selectBudgetByCategoryAndPeriod(state, 'cat:food', november)).toBe(budgets[0]);
  expect(select.selectBudgetByCategoryAndPeriod(state, 'cat:food', yearMonth('2026-10'))).toBeUndefined();
  expect(select.selectBudgetByCategoryAndPeriod(state, 'cat:transport', november)).toBeUndefined();
});

test('deriva saldo, totais e consumo sem duplicar compra ou misturar períodos e categorias', () => {
  const opening = apply(initialFinancialState, account);
  expect(select.selectAccountBalance(opening, 'account:1')).toBe(1000);
  expect(select.selectAccountIncome(opening, 'account:1')).toBe(0);
  expect(select.selectNetWorth(opening)).toBe(1000);

  const state = scenario();
  expect(select.selectAccountBalance(state, 'account:1')).toBe(650);
  expect(select.selectAccountBalance(state, 'account:3')).toBe(700);
  expect(select.selectAccountExpenses(state, 'account:1')).toBe(350);
  expect(select.selectAccountExpenses(state, 'account:3')).toBe(0);
  expect(select.selectAccountIncome(state, 'account:3')).toBe(200);
  expect(select.selectNetWorth(state)).toBe(1350);
  expect(select.selectTransactionTotal(state, 'income')).toBe(200);
  expect(select.selectTransactionTotal(state, 'expense')).toBe(350);

  const filters = Object.freeze({ from: time.today, to: time.today, accountId: 'account:1', cardId: 'card:2', categoryId: 'cat:food' } as const);
  const filtered = select.selectTransactions(state, filters);
  expect(filtered.map(({ id }) => id)).toEqual(['transaction:7']);
  expect(select.selectTransactions(state, filters)).toEqual(filtered);
  expect(Object.isFrozen(filtered)).toBe(true);
  expect(select.selectTransactions(state)).toBe(state.collections.transactions);
  expect(select.selectTransactionTotal(state, 'expense', filters)).toBe(300);
  expect(select.selectTransactionTotal(state, 'income', filters)).toBe(0);
  expect(select.selectBudgetUsage(state, 'budget:4')).toEqual({
    limit: 200, consumed: 300, remaining: 0, exceeded: 100, utilizationPercent: 150,
  });
  expect(Object.isFrozen(select.selectBudgetUsage(state, 'budget:4'))).toBe(true);
  const otherCategory = apply(state, { ...purchase, input: { ...purchase.input, categoryId: 'cat:transport' } });
  expect(select.selectBudgetUsage(otherCategory, 'budget:4')).toEqual(select.selectBudgetUsage(state, 'budget:4'));
});

test('reflete edição e exclusão sem alterar os indicadores das bases anteriores', () => {
  const before = scenario();
  const edited = apply(before, {
    type: 'update', kind: 'transaction', id: 'transaction:7', input: { ...purchase.input, amount: cents(100) },
  });
  const deleted = apply(edited, { type: 'delete', kind: 'transaction', id: 'transaction:7' });
  expect([before, edited, deleted].map(select.selectNetWorth)).toEqual([1350, 1550, 1650]);
  expect([before, edited, deleted].map((state) => select.selectAccountExpenses(state, 'account:1'))).toEqual([350, 150, 50]);
  expect([before, edited, deleted].map((state) => select.selectBudgetUsage(state, 'budget:4').remaining)).toEqual([0, 100, 200]);
  expect(select.selectRecordById(deleted, 'transactions', 'transaction:7')).toBeUndefined();
});

test('reserva e libera saldo sem alterar receitas, despesas ou patrimônio', () => {
  const before = scenario();
  const movement = { accountId: 'account:1', goalId: 'goal:5' } as const;
  const reserved = apply(before, { type: 'record-movement', input: { ...movement, kind: 'contribution', amount: cents(400) } });
  const released = apply(reserved, { type: 'record-movement', input: { ...movement, kind: 'withdrawal', amount: cents(100) } });
  const states = [before, reserved, released];
  expect(states.map((state) => select.selectGoalReserve(state, 'account:1', 'goal:5'))).toEqual([0, 400, 300]);
  expect(states.map((state) => select.selectAccountReserve(state, 'account:1'))).toEqual([0, 400, 300]);
  expect(states.map((state) => select.selectAvailableBalance(state, 'account:1'))).toEqual([650, 250, 350]);
  expect(states.map((state) => select.selectGoalProgress(state, 'goal:5'))).toEqual([
    { accumulated: 0, remaining: 400, utilizationPercent: 0, completed: false },
    { accumulated: 400, remaining: 0, utilizationPercent: 100, completed: true },
    { accumulated: 300, remaining: 100, utilizationPercent: 75, completed: false },
  ]);
  expect(select.selectGoalMovements(before, 'goal:5')).toEqual([]);
  const history = select.selectGoalMovements(released, 'goal:5');
  expect(history.map(({ kind }) => kind)).toEqual(['contribution', 'withdrawal']);
  expect(Object.isFrozen(history)).toBe(true);
  expect(Object.isFrozen(select.selectGoalProgress(released, 'goal:5'))).toBe(true);
  for (const state of states) {
    expect(select.selectNetWorth(state)).toBe(1350);
    expect(select.selectTransactionTotal(state, 'income')).toBe(200);
    expect(select.selectTransactionTotal(state, 'expense')).toBe(350);
  }
});

test('propaga campo e código de referências ausentes e de filtros inválidos', () => {
  const state = scenario();
  const missing = [
    () => select.selectCardAccount(state, 'card:99'),
    () => select.selectTransactionAccount(state, 'transaction:99'),
    () => select.selectBudgetUsage(state, 'budget:99'),
    () => select.selectGoalProgress(state, 'goal:99'),
    () => select.selectGoalMovements(state, 'goal:99'),
  ];
  for (const query of missing) expect(query).toThrow(expect.objectContaining({ code: 'MISSING_REFERENCE', field: 'id' }));
  expect(() => select.selectAccountBalance(state, 'account:99'))
    .toThrow(expect.objectContaining({ code: 'MISSING_REFERENCE', field: 'accountId' }));
  expect(() => select.selectTransactions(state, { from: time.today, to: october }))
    .toThrow(expect.objectContaining({ code: 'INVALID_DATA', field: 'to' }));
});

test('propaga MONEY_OVERFLOW em estado válido com patrimônio fora da faixa', () => {
  const first = apply(initialFinancialState, { ...account, input: { ...account.input, openingBalance: cents(Number.MAX_SAFE_INTEGER) } });
  const state = apply(first, { ...account, input: { ...account.input, openingBalance: cents(1) } });
  expect(select.selectAccountBalance(state, 'account:1')).toBe(Number.MAX_SAFE_INTEGER);
  expect(select.selectAccountBalance(state, 'account:2')).toBe(1);
  expect(() => select.selectNetWorth(state)).toThrow(expect.objectContaining({ code: 'MONEY_OVERFLOW', field: 'amount' }));
  expect(select.selectRecordById(state, 'accounts', 'account:1')).toEqual(first.collections.accounts[0]);
  expect(select.selectAccountBalance(state, 'account:1')).toBe(Number.MAX_SAFE_INTEGER);
  expect(select.selectAccountBalance(state, 'account:2')).toBe(1);
  expect(select.selectTransactionTotal(state, 'expense')).toBe(0);
  expect(state.lastSequence).toBe(2);
});

test('aplica o tipo explícito do total sem alterar o filtro recebido e preserva erros de período', () => {
  const state = scenario();
  const filters = Object.freeze({ type: 'income', from: time.today, to: time.today } as const);
  expect(select.selectTransactionTotal(state, 'expense', filters)).toBe(300);
  expect(filters).toEqual({ type: 'income', from: time.today, to: time.today });
  expect(() => select.selectTransactionTotal(state, 'expense', { from: time.today, to: october }))
    .toThrow(expect.objectContaining({ code: 'INVALID_DATA', field: 'to' }));
});

test('propaga estouro do total de receitas em um estado válido', () => {
  const before = apply(initialFinancialState, account);
  const income = {
    type: 'create', kind: 'transaction', input: {
      type: 'income', amount: cents(Number.MAX_SAFE_INTEGER), categoryId: 'cat:salary', date: time.today,
      source: { kind: 'account', id: 'account:1' },
    },
  } as const;
  const first = apply(before, income);
  const state = apply(first, { ...income, input: { ...income.input, amount: cents(1) } });
  expect(select.selectTransactionTotal(first, 'income')).toBe(Number.MAX_SAFE_INTEGER);
  expect(() => select.selectTransactionTotal(state, 'income'))
    .toThrow(expect.objectContaining({ code: 'MONEY_OVERFLOW', field: 'amount' }));
  expect(select.selectTransactions(state).map(({ amount }) => amount)).toEqual([Number.MAX_SAFE_INTEGER, 1]);
  expect(select.selectTransactionTotal(state, 'expense')).toBe(0);
});

test('restringe o histórico de movimentos à meta consultada', () => {
  let state = scenario();
  state = apply(state, { type: 'create', kind: 'goal', input: { name: 'Viagem', targetAmount: cents(200) } });
  state = apply(state, {
    type: 'record-movement', input: { kind: 'contribution', accountId: 'account:1', goalId: 'goal:5', amount: cents(100) },
  });
  state = apply(state, {
    type: 'record-movement', input: { kind: 'contribution', accountId: 'account:1', goalId: 'goal:9', amount: cents(200) },
  });
  expect(select.selectGoalMovements(state, 'goal:5').map(({ id }) => id)).toEqual(['goal-movement:10']);
  expect(select.selectGoalMovements(state, 'goal:9').map(({ id }) => id)).toEqual(['goal-movement:11']);
});
