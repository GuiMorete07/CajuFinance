import {
  assertUniqueRecordIds,
  createAccount,
  createCard,
  createFinancialCollections,
  createGoal,
  createGoalMovement,
  findRecordById,
  resolveCardAccount,
  resolveGoalMovementReferences,
  resolveTransactionAccount,
  sumMoneyExact,
  Transaction,
} from '../../src/domain';
import { expectDomainError } from './expect-domain-error';

const date = '2026-01-02';
const createdAt = '2026-01-02T10:00:00.000Z';
const metadata = { createdAt, updatedAt: createdAt };
const account = createAccount({
  id: 'account:1', name: 'Conta', openingBalance: 1000, openingDate: date, ...metadata,
});
const card = createCard({ id: 'card:2', name: 'Cartão', accountId: account.id, ...metadata });
const goal = createGoal({ id: 'goal:3', name: 'Meta', targetAmount: 900, ...metadata });
const movement = createGoalMovement({
  id: 'goal-movement:4', goalId: goal.id, accountId: account.id,
  kind: 'contribution', amount: 100, date, createdAt,
});
const income = Transaction.create({
  id: 'transaction:5', type: 'income', amount: 500, date,
  categoryId: 'cat:salary', source: { kind: 'account', id: account.id }, ...metadata,
}).toData();
const purchase = Transaction.create({
  id: 'transaction:6', type: 'expense', amount: 150, date,
  categoryId: 'cat:food', source: { kind: 'card', id: card.id }, ...metadata,
}).toData();

function collectionInput() {
  return {
    accounts: [account], cards: [card], transactions: [income, purchase],
    budgets: [], goals: [goal], goalMovements: [movement],
  };
}

describe('agregação exata de centavos', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const min = Number.MIN_SAFE_INTEGER;

  test.each([
    { values: [], total: 0 },
    { values: [100, -23, 0, -0], total: 77 },
    { values: [-100, 23], total: -77 },
    { values: [max], total: max },
    { values: [min], total: min },
    { values: [-0], total: 0 },
  ])('soma $values em $total', ({ values, total }) => {
    expect(sumMoneyExact(Object.freeze(values))).toBe(total);
  });

  test.each([max, min])('preserva %d com intermediário fora da faixa em diferentes ordens', (limit) => {
    const amount = 2 * Math.sign(limit);
    expect(sumMoneyExact([limit, amount, -amount])).toBe(limit);
    expect(sumMoneyExact([amount, -amount, limit])).toBe(limit);
    expect(sumMoneyExact([-amount, limit, amount])).toBe(limit);
  });

  test.each([[max, 1], [min, -1]] as const)('rejeita total fora da faixa para %d e %d', (limit, delta) => {
    expectDomainError(() => sumMoneyExact([limit, delta]), 'MONEY_OVERFLOW', 'amount');
  });

  test.each([1.25, max + 1, min - 1, NaN, Infinity])('rejeita centavos inválidos (%p)', (value) => {
    expectDomainError(() => sumMoneyExact([max, 2, value, -2]), 'INVALID_DATA', 'amount');
  });

  test('rejeita texto monetário recebido em chamada JavaScript', () => {
    // @ts-expect-error Simula entrada sem checagem estática.
    expectDomainError(() => sumMoneyExact(['10']), 'INVALID_DATA', 'amount');
  });
});

describe('coleções e integridade referencial', () => {
  test('congela as coleções sem alterar os arrays de entrada e guarda somente dados da transação', () => {
    const input = collectionInput();
    const collections = createFinancialCollections(input);
    expect(Object.isFrozen(collections)).toBe(true);
    for (const key of Object.keys(collections) as (keyof typeof collections)[]) {
      expect(Object.isFrozen(collections[key])).toBe(true);
      expect(collections[key]).not.toBe(input[key]);
    }
    input.accounts.pop();
    expect(collections.accounts).toEqual([account]);
    expect(collections.transactions[1]).toBe(purchase);
    expect(Object.isFrozen(collections.transactions[1].source)).toBe(true);
    expect(JSON.parse(JSON.stringify(collections))).toEqual(collections);
  });

  test('localiza pelo ID e sinaliza IDs duplicados com erro estruturado', () => {
    const input = collectionInput();
    expect(findRecordById(input.accounts, account.id)).toBe(account);
    expect(findRecordById(input.accounts, 'account:99')).toBeUndefined();
    expect(() => assertUniqueRecordIds([account, card])).not.toThrow();
    expectDomainError(() => assertUniqueRecordIds([account, card, account]), 'DUPLICATE_ID', 'id');
    input.transactions.push(purchase);
    expectDomainError(() => createFinancialCollections(input), 'DUPLICATE_ID', 'id');
    expect(input.transactions).toHaveLength(3);
  });

  test('resolve a conta da origem direta e da compra por cartão sem alterar transações', () => {
    const collections = createFinancialCollections(collectionInput());
    expect(resolveCardAccount(card, collections)).toBe(account);
    expect(resolveTransactionAccount(income, collections)).toBe(account);
    expect(resolveTransactionAccount(purchase, collections)).toBe(account);
    expect(collections.transactions).toEqual([income, purchase]);
  });

  test('identifica ausência da conta ou do cartão da origem e da conta vinculada', () => {
    const input = collectionInput();
    expectDomainError(() => resolveCardAccount(card, { accounts: [] }), 'MISSING_REFERENCE', 'accountId');
    expectDomainError(() => resolveTransactionAccount(income, { ...input, accounts: [] }), 'MISSING_REFERENCE', 'source.id');
    expectDomainError(() => resolveTransactionAccount(purchase, { ...input, cards: [] }), 'MISSING_REFERENCE', 'source.id');
    expectDomainError(() => resolveTransactionAccount(purchase, { ...input, accounts: [] }), 'MISSING_REFERENCE', 'accountId');
  });

  test('rejeita receita por cartão mesmo que a origem exista', () => {
    expectDomainError(
      () => resolveTransactionAccount({ ...income, source: purchase.source }, collectionInput()),
      'INCOMPATIBLE_SOURCE',
      'source',
    );
  });

  test('resolve conta e meta de movimento e identifica cada referência ausente', () => {
    const input = collectionInput();
    const references = resolveGoalMovementReferences(movement, input);
    expect(references).toEqual({ account, goal });
    expect(Object.isFrozen(references)).toBe(true);
    expectDomainError(() => resolveGoalMovementReferences(movement, { ...input, accounts: [] }), 'MISSING_REFERENCE', 'accountId');
    expectDomainError(() => resolveGoalMovementReferences(movement, { ...input, goals: [] }), 'MISSING_REFERENCE', 'goalId');
  });
});
