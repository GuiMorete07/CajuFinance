import { DomainError, localDate, moneyFromCents, utcTimestamp, yearMonth, type DomainErrorCode } from '@/domain';
import { prepareFinancialOperation, type FinancialCommand, type FinancialOperationTime } from '@/state/financial-actions';
import { financialReducer } from '@/state/financial-reducer';
import { createFinancialState, initialFinancialState, type FinancialState } from '@/state/financial-state';

const time = {
  today: localDate('2026-11-27'),
  timestamp: utcTimestamp('2026-11-28T01:00:00.000Z', 'timestamp'),
};
const later = { ...time, timestamp: utcTimestamp('2026-11-28T02:00:00.000Z', 'timestamp') };
const accountInput = { name: 'Carteira', openingDate: time.today, openingBalance: moneyFromCents(1000), type: 'wallet' } as const;
const cardInput = { name: 'Cartão', accountId: 'account:1' } as const;
const expenseInput = {
  amount: moneyFromCents(100),
  date: time.today,
  type: 'expense',
  categoryId: 'cat:food',
  source: { kind: 'card', id: 'card:2' },
} as const;
const budgetInput = { categoryId: 'cat:food', period: yearMonth('2026-11'), limit: moneyFromCents(600) } as const;
const goalInput = { name: 'Reserva', targetAmount: moneyFromCents(700), dueDate: localDate('2027-01-01') };

function prepare(state: FinancialState, command: FinancialCommand, at: FinancialOperationTime = time) {
  const result = prepareFinancialOperation(state, command, at);
  if (result.status === 'rejected') throw result.error;
  return result.action;
}

function apply(state: FinancialState, command: FinancialCommand, at: FinancialOperationTime = time) {
  const action = prepare(state, command, at);
  const result = financialReducer(state, action);
  expect(result).toBe(action.next);
  return result;
}

function expectRejection(
  state: FinancialState, command: FinancialCommand, code: DomainErrorCode, field: string, at = time,
) {
  const result = prepareFinancialOperation(state, command, at);
  expect(result).toEqual({ status: 'rejected', error: expect.any(DomainError) });
  if (result.status !== 'rejected') throw new Error('A operação deveria ser rejeitada.');
  expect(result.error).toMatchObject({ code, field });
  expect(result.error.message).not.toBe('');
}

const withAccount = apply(initialFinancialState, { type: 'create', kind: 'account', input: accountInput });
const withCard = apply(withAccount, { type: 'create', kind: 'card', input: cardInput });

const crudCases = [
  {
    collection: 'accounts', base: initialFinancialState, id: 'account:1',
    create: { type: 'create', kind: 'account', input: accountInput },
    update: { type: 'update', kind: 'account', id: 'account:1', input: { ...accountInput, name: 'Outra conta' } },
    remove: { type: 'delete', kind: 'account', id: 'account:1' },
  },
  {
    collection: 'cards', base: withAccount, id: 'card:2',
    create: { type: 'create', kind: 'card', input: cardInput },
    update: { type: 'update', kind: 'card', id: 'card:2', input: { ...cardInput, name: 'Outro cartão' } },
    remove: { type: 'delete', kind: 'card', id: 'card:2' },
  },
  {
    collection: 'transactions', base: withCard, id: 'transaction:3',
    create: { type: 'create', kind: 'transaction', input: { ...expenseInput, description: 'Mercado' } },
    update: { type: 'update', kind: 'transaction', id: 'transaction:3', input: { ...expenseInput, amount: moneyFromCents(200) } },
    remove: { type: 'delete', kind: 'transaction', id: 'transaction:3' },
  },
  {
    collection: 'budgets', base: initialFinancialState, id: 'budget:1',
    create: { type: 'create', kind: 'budget', input: budgetInput },
    update: { type: 'update', kind: 'budget', id: 'budget:1', input: { ...budgetInput, limit: moneyFromCents(400) } },
    remove: { type: 'delete', kind: 'budget', id: 'budget:1' },
  },
  {
    collection: 'goals', base: initialFinancialState, id: 'goal:1',
    create: { type: 'create', kind: 'goal', input: goalInput },
    update: { type: 'update', kind: 'goal', id: 'goal:1', input: { ...goalInput, name: 'Viagem' } },
    remove: { type: 'delete', kind: 'goal', id: 'goal:1' },
  },
] satisfies {
  collection: keyof FinancialState['collections'];
  base: FinancialState;
  id: string;
  create: FinancialCommand & { type: 'create' };
  update: FinancialCommand & { type: 'update' };
  remove: FinancialCommand;
}[];

test.each(crudCases)('cria, edita e exclui $collection com metadados e sequência coerentes', ({
  collection, base, id, create, update, remove,
}) => {
  const created = apply(base, create);
  const updated = apply(created, update, later);
  const deleted = apply(updated, remove);

  expect(base.collections[collection]).toEqual([]);
  expect(created.collections[collection]).toEqual([
    { ...create.input, id, createdAt: time.timestamp, updatedAt: time.timestamp },
  ]);
  expect(updated.collections[collection]).toEqual([
    { ...update.input, id, createdAt: time.timestamp, updatedAt: later.timestamp },
  ]);
  expect(deleted.collections[collection]).toEqual([]);
  expect(created.lastSequence).toBe(base.lastSequence + 1);
  expect(updated.lastSequence).toBe(created.lastSequence);
  expect(deleted.lastSequence).toBe(created.lastSequence);
});

test('rejeita referência ausente sem consumir ID e não reutiliza IDs excluídos', () => {
  expectRejection(initialFinancialState, { type: 'create', kind: 'card', input: cardInput }, 'MISSING_REFERENCE', 'accountId');
  expectRejection(initialFinancialState, { type: 'delete', kind: 'account', id: 'account:1' }, 'MISSING_REFERENCE', 'id');
  expectRejection(initialFinancialState, {
    type: 'update', kind: 'account', id: 'account:1', input: accountInput,
  }, 'MISSING_REFERENCE', 'id');
  const created = apply(initialFinancialState, { type: 'create', kind: 'account', input: accountInput });
  expect(created.collections.accounts[0].id).toBe('account:1');
  const deleted = apply(created, { type: 'delete', kind: 'account', id: 'account:1' });
  const next = apply(deleted, { type: 'create', kind: 'account', input: accountInput });
  expect(next.collections.accounts[0].id).toBe('account:2');
  expect(next.lastSequence).toBe(2);
});

test('preserva vínculos históricos de contas e cartões e encaminha erros do domínio', () => {
  expectRejection(withCard, { type: 'delete', kind: 'account', id: 'account:1' }, 'RECORD_IN_USE', 'accountId');
  const purchased = apply(withCard, { type: 'create', kind: 'transaction', input: expenseInput });
  expectRejection(purchased, { type: 'delete', kind: 'card', id: 'card:2' }, 'RECORD_IN_USE', 'cardId');
  const secondAccount = apply(purchased, { type: 'create', kind: 'account', input: accountInput });
  expectRejection(secondAccount, {
    type: 'update', kind: 'card', id: 'card:2', input: { ...cardInput, accountId: 'account:4' },
  }, 'CARD_ACCOUNT_CHANGE_BLOCKED', 'accountId');
  expect(secondAccount.collections.transactions).toEqual(purchased.collections.transactions);
});

test('registra contribuição e retirada compensatória e preserva o histórico', () => {
  const base = apply(withAccount, { type: 'create', kind: 'goal', input: goalInput });
  const movement = { goalId: 'goal:2', accountId: 'account:1', amount: moneyFromCents(800) } as const;
  const reserved = apply(base, { type: 'record-movement', input: { ...movement, kind: 'contribution' } });
  expect(reserved.lastSequence).toBe(3);
  expect(reserved.collections.goalMovements).toEqual([
    { ...movement, id: 'goal-movement:3', kind: 'contribution', date: time.today, createdAt: time.timestamp },
  ]);
  expectRejection(reserved, {
    type: 'update', kind: 'account', id: 'account:1', input: { ...accountInput, openingBalance: moneyFromCents(799) },
  }, 'UNCOVERED_ACCOUNT_RESERVE', 'accountId');
  expectRejection(reserved, {
    type: 'record-movement', input: { ...movement, amount: moneyFromCents(201), kind: 'contribution' },
  }, 'UNCOVERED_ACCOUNT_RESERVE', 'accountId');
  const released = apply(reserved, { type: 'record-movement', input: { ...movement, kind: 'withdrawal' } }, later);
  expect(released.lastSequence).toBe(4);
  expect(released.collections.goalMovements).toEqual([
    reserved.collections.goalMovements[0],
    { ...movement, id: 'goal-movement:4', kind: 'withdrawal', date: later.today, createdAt: later.timestamp },
  ]);
  const deleted = apply(released, { type: 'delete', kind: 'goal', id: 'goal:2' }, later);
  expect(deleted.lastSequence).toBe(4);
  expect(deleted.collections).toEqual({ ...released.collections, goals: [], goalMovements: [] });
});

test('encaminha erros de valor e de exaustão do alocador', () => {
  expectRejection(withCard, {
    type: 'create', kind: 'transaction', input: { ...expenseInput, amount: moneyFromCents(0) },
  }, 'NON_POSITIVE_AMOUNT', 'amount');
  const exhausted = createFinancialState(withAccount.collections, Number.MAX_SAFE_INTEGER);
  expectRejection(exhausted, { type: 'create', kind: 'card', input: cardInput }, 'ID_SEQUENCE_EXHAUSTED', 'sequence');
  const edited = apply(exhausted, { type: 'update', kind: 'account', id: 'account:1', input: accountInput }, later);
  expect(edited.lastSequence).toBe(Number.MAX_SAFE_INTEGER);
});

test('publica um snapshot imutável e independente das entradas mutáveis', () => {
  const source: { kind: 'card'; id: `card:${number}` } = { kind: 'card', id: 'card:2' };
  const input = { ...expenseInput, source };
  const action = prepare(withCard, { type: 'create', kind: 'transaction', input });
  const published = financialReducer(withCard, action);
  input.amount = moneyFromCents(900);
  source.id = 'card:99';

  expect(withCard.collections.transactions).toEqual([]);
  expect(withCard.lastSequence).toBe(2);
  expect(published.lastSequence).toBe(3);
  expect(published.collections.transactions[0]).toMatchObject({
    id: 'transaction:3', amount: 100, source: { id: 'card:2' },
  });
  for (const value of [action, published, published.collections, published.collections.transactions,
    published.collections.transactions[0], published.collections.transactions[0].source]) {
    expect(Object.isFrozen(value)).toBe(true);
  }
});

test('prepara propostas determinísticas e reconstrói uma proposta sobre a base atual após descarte', () => {
  const create: FinancialCommand = { type: 'create', kind: 'account', input: accountInput };
  const createBudget: FinancialCommand = { type: 'create', kind: 'budget', input: budgetInput };
  const first = prepare(initialFinancialState, create);
  const competing = prepare(initialFinancialState, createBudget);
  expect(prepare(initialFinancialState, create)).toEqual(first);
  expect(competing.next.collections.budgets[0].id).toBe('budget:1');
  const published = financialReducer(initialFinancialState, first);
  expect(financialReducer(published, competing)).toBe(published);
  expect(published.collections.budgets).toEqual([]);
  const rebased = apply(published, createBudget);
  expect(rebased.collections.accounts[0].id).toBe('account:1');
  expect(rebased.collections.budgets[0].id).toBe('budget:2');
  expect(rebased.lastSequence).toBe(2);
});

test('rejeita propriedades acessoras nas entradas e deixa erros inesperados propagarem', () => {
  const failure = new Error('falha inesperada');
  const input = { ...accountInput };
  Object.defineProperty(input, 'name', { get() { throw failure; } });
  expectRejection(initialFinancialState, { type: 'create', kind: 'account', input }, 'INVALID_DATA', 'input');
  const command = { type: 'create', kind: 'account', get input(): typeof accountInput { throw failure; } } as const;
  expect(() => prepareFinancialOperation(initialFinancialState, command, time)).toThrow(failure);
});

test('deriva ID e metadados da operação mesmo quando a entrada inclui chaves extras', () => {
  const input = { ...accountInput, id: 'account:99', createdAt: 'inválido', updatedAt: 'inválido' };
  const created = apply(initialFinancialState, { type: 'create', kind: 'account', input });
  const edited = apply(created, { type: 'update', kind: 'account', id: 'account:1', input }, later);
  expect(edited.collections.accounts[0]).toMatchObject({
    id: 'account:1', createdAt: time.timestamp, updatedAt: later.timestamp,
  });
  expect(edited.lastSequence).toBe(1);
});

test('rejeita tipo de comando desconhecido mesmo com dados suficientes para editar', () => {
  const original = withAccount.collections.accounts[0];
  // Simula um comando recebido em execução sem as garantias do TypeScript.
  const unknownCommand = {
    type: 'replace', kind: 'account', id: 'account:1', input: { ...accountInput, name: 'Alterado' },
  } as unknown as FinancialCommand;

  expectRejection(withAccount, unknownCommand, 'INVALID_DATA', 'type', later);
  expect(withAccount).toEqual({ collections: { ...initialFinancialState.collections, accounts: [original] }, lastSequence: 1 });
  expect(withAccount.collections.accounts[0]).toBe(original);
  expect(original).toMatchObject({ name: 'Carteira', createdAt: time.timestamp, updatedAt: time.timestamp });
});

test('rejeita entidade desconhecida em um comando de exclusão', () => {
  // Simula um discriminante de entidade vindo de fora do contrato tipado.
  const command = { type: 'delete', kind: 'unknown', id: 'account:1' } as unknown as FinancialCommand;
  expectRejection(withAccount, command, 'INVALID_DATA', 'kind');
  expect(withAccount.collections.accounts.map(({ id }) => id)).toEqual(['account:1']);
  expect(withAccount.lastSequence).toBe(1);
});

test('rejeita timestamp inválido e atualização anterior à criação sem alterar a base', () => {
  const create: FinancialCommand = { type: 'create', kind: 'account', input: accountInput };
  const update: FinancialCommand = {
    type: 'update', kind: 'account', id: 'account:1', input: { ...accountInput, name: 'Alterado' },
  };
  // Simula timestamp externo que não passou pelo construtor do tipo marcado.
  const invalid = { ...time, timestamp: 'inválido' as FinancialOperationTime['timestamp'] };
  const earlier = { ...time, timestamp: utcTimestamp('2026-11-28T00:00:00Z', 'timestamp') };

  expectRejection(withAccount, create, 'INVALID_DATA', 'createdAt', invalid);
  expectRejection(withAccount, update, 'INVALID_DATA', 'updatedAt', invalid);
  expectRejection(withAccount, update, 'INVALID_METADATA_ORDER', 'updatedAt', earlier);
  expect(withAccount.collections.accounts).toEqual([
    { ...accountInput, id: 'account:1', createdAt: time.timestamp, updatedAt: time.timestamp },
  ]);
  expect(withAccount.lastSequence).toBe(1);
  expect(apply(withAccount, create, later).collections.accounts[1].id).toBe('account:2');
});

test('publica apenas a primeira de duas criações do mesmo tipo preparadas sobre a mesma base', () => {
  const create: FinancialCommand = { type: 'create', kind: 'account', input: accountInput };
  const other: FinancialCommand = { ...create, input: { ...accountInput, name: 'Segunda conta' } };
  const first = prepare(initialFinancialState, create);
  const second = prepare(initialFinancialState, other);

  expect([first, second].map(({ next }) => [next.collections.accounts[0].id, next.lastSequence]))
    .toEqual([['account:1', 1], ['account:1', 1]]);
  const published = financialReducer(initialFinancialState, first);
  expect(financialReducer(published, second)).toBe(published);
  expect(published.collections.accounts.map(({ name }) => name)).toEqual(['Carteira']);
  expect(published.lastSequence).toBe(1);
  const retried = apply(published, other);
  expect(retried.collections.accounts.map(({ id, name }) => [id, name]))
    .toEqual([['account:1', 'Carteira'], ['account:2', 'Segunda conta']]);
  expect(retried.lastSequence).toBe(2);
});
