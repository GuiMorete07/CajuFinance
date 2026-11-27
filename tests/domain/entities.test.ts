import {
  accountTypeLabels, categories, createAccount, createBudget, createCard,
  createGoal, createGoalMovement, DomainError, Transaction,
} from '../../src/domain';
import { expectDomainError } from './expect-domain-error';

const createdAt = '2026-01-02T10:00:00.000Z';
const metadata = { createdAt, updatedAt: createdAt };
const account = { id: 'account:1', name: '  Conta de teste  ', openingBalance: 1000, openingDate: '2026-01-01', ...metadata };
const card = { id: 'card:2', name: ' Cartão de teste ', accountId: 'account:1', ...metadata };
const transaction = {
  id: 'transaction:3', type: 'income', amount: 100, date: '2026-01-02',
  categoryId: 'cat:salary', source: { kind: 'account', id: 'account:1' }, ...metadata,
};
const budget = { id: 'budget:4', categoryId: 'cat:food', period: '2026-01', limit: 1000, ...metadata };
const goal = { id: 'goal:5', name: 'Meta de teste', targetAmount: 2000, ...metadata };
const movement = {
  id: 'goal-movement:6', goalId: 'goal:5', accountId: 'account:1',
  kind: 'contribution', amount: 200, date: '2026-01-02', createdAt,
};

describe('contas e cartões', () => {
  test('aceita nomes iguais em contas com IDs distintos', () => {
    const first = createAccount(account);
    const second = createAccount({ ...account, id: 'account:20' });
    expect(first).toMatchObject({ id: 'account:1', name: 'Conta de teste' });
    expect(second).toMatchObject({ id: 'account:20', name: first.name });
  });

  test.each([1000, 0, -1000])('aceita saldo inicial %d', (openingBalance) => {
    expect(createAccount({ ...account, openingBalance })).toMatchObject({ name: 'Conta de teste', openingBalance });
  });

  test.each([
    ['checking', 'Conta corrente'], ['savings', 'Poupança'], ['wallet', 'Carteira'], ['other', 'Outra'],
  ] as const)('aceita o tipo de conta %s', (type, label) => {
    expect(createAccount({ ...account, type }).type).toBe(type);
    expect(accountTypeLabels[type]).toBe(label);
  });

  test('permite omitir o tipo e rejeita tipo desconhecido', () => {
    expect(createAccount(account)).not.toHaveProperty('type');
    expectDomainError(() => createAccount({ ...account, type: 'unknown' }), 'INVALID_DATA', 'type');
  });

  test.each([
    { name: ' ' }, { id: 'card:1' }, { openingDate: undefined }, { openingBalance: undefined },
    { type: 'investments' }, { createdAt: undefined },
  ])('rejeita conta com campo inválido (%j)', (change) => {
    expect(() => createAccount({ ...account, ...change })).toThrow(DomainError);
  });

  test('cria cartão com nome aparado e referência tipada', () => {
    expect(createCard(card)).toEqual({ ...card, name: 'Cartão de teste' });
  });

  test.each([{ accountId: undefined }, { accountId: 'card:1' }, { name: '' }, { updatedAt: undefined }])(
    'rejeita cartão com campo inválido (%j)',
    (change) => expect(() => createCard({ ...card, ...change })).toThrow(DomainError),
  );
});

describe('transações e categorias', () => {
  test('cria receita de conta', () => {
    const entity = Transaction.create(transaction);
    expect(entity.isExpense()).toBe(false);
    expect(entity.toData()).toEqual(transaction);
  });

  test.each([
    { kind: 'account', id: 'account:1' },
    { kind: 'card', id: 'card:2' },
  ])('cria despesa com origem %j', (source) => {
    const entity = Transaction.create({ ...transaction, type: 'expense', categoryId: 'cat:food', source });
    expect(entity.isExpense()).toBe(true);
    expect(entity.toData().source).toEqual(source);
  });

  test('rejeita receita com cartão', () => {
    expect(() => Transaction.create({ ...transaction, source: { kind: 'card', id: 'card:2' } }))
      .toThrow(expect.objectContaining({ code: 'INCOMPATIBLE_SOURCE', kind: 'invariant-violation' }));
  });

  test.each([0, -1])('rejeita transação de valor %d', (amount) => {
    expect(() => Transaction.create({ ...transaction, amount }))
      .toThrow(expect.objectContaining({ code: 'NON_POSITIVE_AMOUNT' }));
  });

  test.each([
    { type: 'expense' },
    { categoryId: 'cat:food' },
  ])('rejeita categoria incompatível (%j)', (change) => {
    expect(() => Transaction.create({ ...transaction, ...change }))
      .toThrow(expect.objectContaining({ code: 'INCOMPATIBLE_CATEGORY' }));
  });

  test.each([{ categoryId: 'cat:unknown' }, { source: { kind: 'account', id: 'card:2' } }, { type: 'transfer' }])(
    'rejeita contrato inválido (%j)',
    (change) => expect(() => Transaction.create({ ...transaction, ...change }))
      .toThrow(expect.objectContaining({ code: 'INVALID_DATA', kind: 'invalid-data' })),
  );

  test('mantém o catálogo de cinco receitas e nove despesas, sem IDs duplicados', () => {
    expect(categories.filter(({ type }) => type === 'income')).toHaveLength(5);
    expect(categories.filter(({ type }) => type === 'expense')).toHaveLength(9);
    expect(new Set(categories.map(({ id }) => id)).size).toBe(categories.length);
    expect(categories.every((category) => category.id.startsWith('cat:') && Object.isFrozen(category))).toBe(true);
    expect(Object.isFrozen(categories)).toBe(true);
    const expected = [
      ['cat:salary', 'Salário', 'income'],
      ['cat:self-employment', 'Trabalho autônomo', 'income'],
      ['cat:earnings', 'Rendimentos', 'income'],
      ['cat:reimbursements', 'Reembolsos', 'income'],
      ['cat:other-income', 'Outras receitas', 'income'],
      ['cat:food', 'Alimentação', 'expense'],
      ['cat:housing', 'Moradia', 'expense'],
      ['cat:transport', 'Transporte', 'expense'],
      ['cat:health', 'Saúde', 'expense'],
      ['cat:education', 'Educação', 'expense'],
      ['cat:leisure', 'Lazer', 'expense'],
      ['cat:shopping', 'Compras', 'expense'],
      ['cat:services', 'Serviços e assinaturas', 'expense'],
      ['cat:other-expenses', 'Outras despesas', 'expense'],
    ];
    expect(categories.map(({ id, name, type }) => [id, name, type])).toEqual(expected);
  });
});

describe('orçamentos, metas e movimentos', () => {
  test('cria orçamento mensal para categoria de despesa', () => expect(createBudget(budget)).toEqual(budget));

  test.each([
    [{ limit: 0 }, 'NON_POSITIVE_AMOUNT'],
    [{ limit: -1 }, 'NON_POSITIVE_AMOUNT'],
    [{ period: '2026-13' }, 'INVALID_DATA'],
    [{ categoryId: 'cat:salary' }, 'INCOMPATIBLE_CATEGORY'],
  ])('rejeita orçamento inválido (%j)', (change, code) => {
    expect(() => createBudget({ ...budget, ...change })).toThrow(expect.objectContaining({ code }));
  });

  test('cria meta com ou sem prazo', () => {
    expect(createGoal(goal)).toEqual(goal);
    expect(createGoal({ ...goal, dueDate: '2026-12-31' }).dueDate).toBe('2026-12-31');
  });

  test.each([{ targetAmount: 0 }, { targetAmount: -1 }, { name: ' ' }, { dueDate: '2026-02-29' }])(
    'rejeita meta inválida (%j)',
    (change) => expect(() => createGoal({ ...goal, ...change })).toThrow(DomainError),
  );

  test.each(['contribution', 'withdrawal'])('cria movimento válido do tipo %s', (kind) => {
    expect(createGoalMovement({ ...movement, kind })).toEqual({ ...movement, kind });
  });

  test.each([{ amount: 0 }, { amount: -1 }, { kind: 'transfer' }, { goalId: 'card:5' }, { accountId: undefined }])(
    'rejeita movimento inválido (%j)',
    (change) => expect(() => createGoalMovement({ ...movement, ...change })).toThrow(DomainError),
  );
});

describe('imutabilidade e reconstrução', () => {
  test.each([
    ['Account', createAccount, { ...account, type: 'checking' }, 'openingBalance', 'INVALID_DATA'],
    ['Card', createCard, card, 'accountId', 'INVALID_DATA'],
    ['Transaction', (input: unknown) => Transaction.create(input).toData(), transaction, 'amount', 'NON_POSITIVE_AMOUNT'],
    ['Budget', createBudget, budget, 'limit', 'NON_POSITIVE_AMOUNT'],
    ['Goal', createGoal, { ...goal, dueDate: '2026-12-31' }, 'targetAmount', 'NON_POSITIVE_AMOUNT'],
    ['GoalMovement', createGoalMovement, movement, 'amount', 'NON_POSITIVE_AMOUNT'],
  ] as const)('reconstrói %s via JSON e revalida a invariante', (_name, create, input, field, code) => {
    const original = create(input);
    const decoded: unknown = JSON.parse(JSON.stringify(original));
    const restored = create(decoded);
    expect(restored).toStrictEqual(original);
    expect(Object.isFrozen(restored)).toBe(true);
    if ('source' in restored) expect(Object.isFrozen(restored.source)).toBe(true);
    expectDomainError(() => create({ ...restored, [field]: code === 'INVALID_DATA' ? undefined : 0 }), code, field);
  });

  test.each([null, [], new Date(), Object.create(account)])(
    'rejeita entrada incompatível %p',
    (input) => expectDomainError(() => createAccount(input), 'INVALID_DATA', 'account'),
  );

  test('rejeita campo próprio obrigatório ausente', () => {
    expectDomainError(() => createAccount({ ...metadata, id: 'account:1' }), 'INVALID_DATA', 'name');
  });

  test('aceita objeto com protótipo nulo sem alterar a entrada', () => {
    const input = Object.freeze(Object.setPrototypeOf({ ...account }, null));
    expect(createAccount(input)).toStrictEqual(createAccount(account));
    expect(Object.getPrototypeOf(input)).toBeNull();
    expect(input.name).toBe(account.name);
  });

  test.each([null, [], new Date(), Object.create(transaction.source)])(
    'rejeita origem aninhada incompatível %p',
    (source) => expectDomainError(() => Transaction.create({ ...transaction, source }), 'INVALID_DATA', 'source'),
  );

  test('rejeita acessores sem executar getters e preserva os descritores', () => {
    const getter = jest.fn(() => 'account:1');
    const input = Object.defineProperty({ ...account }, 'id', { get: getter });
    const source = Object.defineProperty({ ...transaction.source }, 'id', { get: getter });
    expectDomainError(() => createAccount(input), 'INVALID_DATA', 'account');
    expectDomainError(() => Transaction.create({ ...transaction, source }), 'INVALID_DATA', 'source');
    expect(getter).not.toHaveBeenCalled();
    expect(Object.getOwnPropertyDescriptor(input, 'id')?.get).toBe(getter);
    expect(Object.getOwnPropertyDescriptor(source, 'id')?.get).toBe(getter);
  });
  test('preserva o objeto de entrada e isola a origem da transação', () => {
    const input = { ...transaction, description: '  Descrição de teste  ', source: { ...transaction.source } };
    const snapshot = Transaction.create(input).toData();
    expect(input.description).toBe('  Descrição de teste  ');
    input.source.id = 'account:99';
    expect(snapshot.description).toBe('Descrição de teste');
    expect(snapshot.source.id).toBe('account:1');
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.source)).toBe(true);
  });

  test('valida novamente dados na reconstrução de JSON', () => {
    const snapshot = Transaction.create(transaction).toData();
    const decoded: unknown = JSON.parse(JSON.stringify(snapshot));
    expect(Transaction.create(decoded).toData()).toEqual(snapshot);
    expect(() => Transaction.create({ ...snapshot, amount: 1.5 })).toThrow(DomainError);
    const accountData = createAccount(account);
    expect(createAccount(JSON.parse(JSON.stringify(accountData)))).toEqual(accountData);
    expect(Object.isFrozen(accountData)).toBe(true);
  });

  test('rejeita dados estruturais incompatíveis e normaliza a descrição opcional', () => {
    expect(() => Transaction.create(null)).toThrow(expect.objectContaining({ field: 'transaction' }));
    expect(() => Transaction.create({ ...transaction, description: 100 })).toThrow(
      expect.objectContaining({ field: 'description' }),
    );
    expect(Transaction.create({ ...transaction, description: '  ' }).toData())
      .not.toHaveProperty('description');
  });

  test('rejeita metadados fora de ordem e preserva apenas campos do contrato', () => {
    expect(() => createGoal({ ...goal, updatedAt: '2026-01-01T10:00:00.000Z' }))
      .toThrow(expect.objectContaining({ code: 'INVALID_METADATA_ORDER' }));
    expect(createCard({ ...card, extra: 'campo de teste' })).not.toHaveProperty('extra');
  });
});
