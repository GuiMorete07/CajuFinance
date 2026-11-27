import { createAccount, deleteFinancialRecord, localDate, validateProposedState } from '@/domain';
import { financialReducer, type FinancialAction } from '@/state/financial-reducer';
import { createFinancialState, initialFinancialState } from '@/state/financial-state';

const today = localDate('2026-11-27');
const account = createAccount({
  id: 'account:1',
  name: 'Carteira',
  openingBalance: 0,
  openingDate: today,
  createdAt: '2026-11-27T12:00:00.000Z',
  updatedAt: '2026-11-27T12:00:00.000Z',
});

const createdCollections = validateProposedState(initialFinancialState.collections, {
  ...initialFinancialState.collections,
  accounts: [account],
}, today);

const createAction: FinancialAction = {
  type: 'commit',
  previous: initialFinancialState,
  next: createFinancialState(createdCollections, 1),
};

test('inicia com seis coleções vazias e imutáveis e sequência zero', () => {
  expect(initialFinancialState).toEqual({
    collections: {
      accounts: [], cards: [], transactions: [], budgets: [], goals: [], goalMovements: [],
    },
    lastSequence: 0,
  });
  expect(Object.isFrozen(initialFinancialState)).toBe(true);
  expect(Object.isFrozen(initialFinancialState.collections)).toBe(true);
  for (const collection of Object.values(initialFinancialState.collections)) {
    expect(Object.isFrozen(collection)).toBe(true);
  }
});

test('publica coleções validadas e sequência juntas sem modificar as entradas', () => {
  const action = Object.freeze(createAction);
  const result = financialReducer(initialFinancialState, action);

  expect(result.collections).toBe(createdCollections);
  expect(result.collections.accounts).toEqual([account]);
  expect(result.lastSequence).toBe(1);
  expect(Object.isFrozen(result)).toBe(true);
  expect(result).toBe(action.next);
  expect(initialFinancialState.collections.accounts).toEqual([]);
  expect(initialFinancialState.lastSequence).toBe(0);
  expect(financialReducer(initialFinancialState, action)).toBe(result);
});

test('preserva a sequência após excluir o último registro emitido', () => {
  const current = financialReducer(initialFinancialState, createAction);
  const collections = deleteFinancialRecord(current.collections, 'accounts', account.id, today);
  const result = financialReducer(current, {
    type: 'commit',
    previous: current,
    next: createFinancialState(collections, current.lastSequence),
  });

  expect(result.collections.accounts).toEqual([]);
  expect(result.lastSequence).toBe(1);
});

test('preserva a referência atual ao receber uma transição preparada sobre estado anterior', () => {
  const current = financialReducer(initialFinancialState, createAction);
  expect(financialReducer(current, createAction)).toBe(current);
});

test.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
  'preserva registros e sequência quando a próxima sequência é %s',
  (lastSequence) => {
    const current = financialReducer(initialFinancialState, createAction);
    expect(financialReducer(current, {
      type: 'commit',
      previous: current,
      next: createFinancialState(initialFinancialState.collections, lastSequence),
    })).toBe(current);
  },
);

test('preserva a referência atual em uma transição sem alterações', () => {
  expect(financialReducer(initialFinancialState, {
    type: 'commit',
    previous: initialFinancialState,
    next: createFinancialState(initialFinancialState.collections, 0),
  })).toBe(initialFinancialState);
});
