import { DomainError, localDate, moneyFromCents, utcTimestamp, yearMonth } from '@/domain';
import {
  deserializeFinancialSnapshot, FinancialSnapshotError, serializeFinancialSnapshot,
} from '@/persistence/financial-snapshot';
import { prepareFinancialOperation, type FinancialCommand } from '@/state/financial-actions';
import { financialReducer } from '@/state/financial-reducer';
import { initialFinancialState, type FinancialState } from '@/state/financial-state';

const today = localDate('2026-11-28');
const day = localDate('2026-11-27');
const time = { today: day, timestamp: utcTimestamp('2026-11-27T12:00:00.000Z', 'timestamp') };
const cents = moneyFromCents;
const account = {
  type: 'create', kind: 'account',
  input: { name: 'Carteira', openingDate: day, openingBalance: cents(10000), type: 'wallet' },
} as const;

function apply(state: FinancialState, command: FinancialCommand): FinancialState {
  const result = prepareFinancialOperation(state, command, time);
  if (result.status === 'rejected') throw result.error;
  return financialReducer(state, result.action);
}

const commands: FinancialCommand[] = [
  account,
  { type: 'create', kind: 'card', input: { name: 'Cartão', accountId: 'account:1' } },
  { type: 'create', kind: 'transaction', input: {
    type: 'expense', categoryId: 'cat:food', amount: cents(2000), date: day,
    source: { kind: 'card', id: 'card:2' }, description: 'Mercado',
  } },
  { type: 'create', kind: 'budget', input: { categoryId: 'cat:food', period: yearMonth('2026-11'), limit: cents(3000) } },
  { type: 'create', kind: 'goal', input: { name: 'Viagem', targetAmount: cents(4000), dueDate: today } },
  { type: 'record-movement', input: { kind: 'contribution', accountId: 'account:1', goalId: 'goal:5', amount: cents(1000) } },
];
const state = commands.reduce(apply, initialFinancialState);
const snapshot = { schemaVersion: 1, lastSequence: state.lastSequence, ...state.collections };

function restore(value: unknown): FinancialState {
  return deserializeFinancialSnapshot(JSON.stringify(value), today);
}

test('faz ida e volta do estado inicial vazio com o envelope v1', () => {
  const raw = serializeFinancialSnapshot(initialFinancialState);
  expect(JSON.parse(raw)).toEqual({ schemaVersion: 1, lastSequence: 0, ...initialFinancialState.collections });
  expect(deserializeFinancialSnapshot(raw, today)).toEqual(initialFinancialState);
});

test('reconstrói as seis coleções e o histórico com metadados e opcionais, sem indicadores', () => {
  const raw = serializeFinancialSnapshot(state);
  expect(JSON.parse(raw)).toEqual(snapshot);
  const restored = deserializeFinancialSnapshot(raw, today);
  expect(restored).toEqual(state);
  expect(restored.collections.transactions[0].source).toEqual({ kind: 'card', id: 'card:2' });
  expect(restored.collections.goalMovements[0]).toMatchObject({ date: day, goalId: 'goal:5', accountId: 'account:1' });
  expect(restored.collections.accounts[0].type).toBe('wallet');
  expect(restored.collections.transactions[0].description).toBe('Mercado');
  expect(restored.collections.goals[0].dueDate).toBe(today);
  expect(restored.collections.goalMovements[0]).not.toHaveProperty('updatedAt');
  expect(Object.isFrozen(restored)).toBe(true);
  expect(Object.isFrozen(restored.collections)).toBe(true);
  for (const records of Object.values(restored.collections)) {
    expect(Object.isFrozen(records)).toBe(true);
    expect(records.every(Object.isFrozen)).toBe(true);
  }
  expect(Object.isFrozen(restored.collections.transactions[0].source)).toBe(true);
  const withDerivedValues = { ...state, netWorth: 8000, categories: ['cat:food'], receipt: Symbol() };
  expect(serializeFinancialSnapshot(withDerivedValues)).toBe(raw);
});

test('ignora campos desconhecidos no envelope e nas entidades', () => {
  const restored = restore({
    ...snapshot,
    netWorth: 8000,
    accounts: [{ ...snapshot.accounts[0], computedBalance: 8000 }],
    transactions: [{
      ...snapshot.transactions[0],
      source: { ...snapshot.transactions[0].source, extra: true },
    }],
  });
  expect(restored).toEqual(state);
  expect(JSON.parse(serializeFinancialSnapshot(restored))).toEqual(snapshot);
});

test('distingue JSON inválido e omite conteúdo sensível da mensagem', () => {
  const decode = () => deserializeFinancialSnapshot('{"nome":"registro-privado",', today);
  expect(decode).toThrow(FinancialSnapshotError);
  expect(decode).toThrow(expect.objectContaining({ code: 'INVALID_JSON', field: 'snapshot' }));
  expect(decode).toThrow('O conteúdo financeiro não é um JSON válido.');
});

test.each([null, [], true, 42, 'texto'])('rejeita envelope com valor %j', (value) => {
  expect(() => restore(value)).toThrow(expect.objectContaining({ code: 'INVALID_ENVELOPE', field: 'snapshot' }));
});

test.each([undefined, '1', 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])('rejeita versão malformada ou ausente %s', (schemaVersion) => {
  expect(() => restore({ ...snapshot, schemaVersion }))
    .toThrow(expect.objectContaining({ code: 'INVALID_VERSION', field: 'schemaVersion' }));
});

test('distingue versão válida desconhecida sem interpretar as coleções', () => {
  expect(() => restore({ schemaVersion: 2 }))
    .toThrow(expect.objectContaining({ code: 'UNSUPPORTED_VERSION', field: 'schemaVersion' }));
});

const [savedAccount] = snapshot.accounts;
const [savedCard] = snapshot.cards;
const [transaction] = snapshot.transactions;
const [budget] = snapshot.budgets;
const [movement] = snapshot.goalMovements;

test.each([
  [{ accounts: undefined }, 'INVALID_DATA', 'accounts'],
  [{ accounts: [{ ...savedAccount, openingBalance: 1.5 }] }, 'INVALID_DATA', 'openingBalance'],
  [{ transactions: [{ ...transaction, date: '2026-02-30' }] }, 'INVALID_DATA', 'date'],
  [{ accounts: [{ ...savedAccount, id: 'account:01' }] }, 'INVALID_DATA', 'id'],
  [{ accounts: [savedAccount, savedAccount] }, 'DUPLICATE_ID', 'id'],
  [{ cards: [{ ...savedCard, accountId: 'account:99' }] }, 'MISSING_REFERENCE', 'accountId'],
  [{ budgets: [budget, { ...budget, id: 'budget:7' }], lastSequence: 7 }, 'DUPLICATE_BUDGET_PERIOD', 'period'],
  [{ goalMovements: [{ ...movement, kind: 'withdrawal' }] }, 'NEGATIVE_GOAL_RESERVE', 'amount'],
  [{ goalMovements: [{ ...movement, amount: 8001 }] }, 'UNCOVERED_ACCOUNT_RESERVE', 'accountId'],
  [{ goalMovements: [{ ...movement, date: '2026-11-29' }] }, 'GOAL_MOVEMENT_DATE_OUT_OF_RANGE', 'date'],
])('preserva o erro do domínio para %j', (changes, code, field) => {
  const decode = () => restore({ ...snapshot, ...changes });
  expect(decode).toThrow(DomainError);
  expect(decode).toThrow(expect.objectContaining({ code, field }));
});

test('rejeita sufixos duplicados em tipos distintos após validar os vínculos', () => {
  expect(() => restore({
    ...snapshot,
    cards: [{ ...savedCard, id: 'card:1' }],
    transactions: [{ ...transaction, source: { kind: 'card', id: 'card:1' } }],
  })).toThrow(expect.objectContaining({ code: 'INVALID_SEQUENCE', field: 'id' }));
});

test.each([undefined, -1, 0.5, Number.MAX_SAFE_INTEGER + 1, 5, '6'])('rejeita contador inválido %s', (lastSequence) => {
  expect(() => restore({ ...snapshot, lastSequence }))
    .toThrow(expect.objectContaining({ code: 'INVALID_SEQUENCE', field: 'lastSequence' }));
});

test('aceita lacunas, contador maior e estado vazio com contador positivo', () => {
  expect(restore({ ...snapshot, budgets: [], lastSequence: 12 }).lastSequence).toBe(12);
  const restored = restore({ ...initialFinancialState.collections, schemaVersion: 1, lastSequence: 12 });
  expect(restored).toEqual({ ...initialFinancialState, lastSequence: 12 });
  expect(apply(restored, account).collections.accounts[0].id).toBe('account:13');
});

test('preserva o contador após exclusão do maior ID e retoma a alocação sem reutilização', () => {
  const created = apply(state, { type: 'create', kind: 'account', input: account.input });
  const deleted = apply(created, { type: 'delete', kind: 'account', id: 'account:7' });
  const restored = deserializeFinancialSnapshot(serializeFinancialSnapshot(deleted), today);
  expect(restored.lastSequence).toBe(7);
  const next = apply(restored, account);
  expect(next.collections.accounts.map(({ id }) => id)).toEqual(['account:1', 'account:8']);
  expect(next.lastSequence).toBe(8);
});

test('aceita limite seguro e mantém a regra de exaustão das ações', () => {
  const restored = restore({ ...snapshot, lastSequence: Number.MAX_SAFE_INTEGER });
  expect(restored.lastSequence).toBe(Number.MAX_SAFE_INTEGER);
  expect(prepareFinancialOperation(restored, account, time)).toMatchObject({
    status: 'rejected', error: { code: 'ID_SEQUENCE_EXHAUSTED', field: 'sequence' },
  });
});
