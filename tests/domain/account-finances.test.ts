import {
  calculateAccountBalance, calculateAccountExpenses, calculateAccountIncome, calculateNetWorth,
  createAccount, createCard, createFinancialCollections, createGoalMovement, filterTransactions,
  localDate, Transaction, validateAccountHistory, validateCardLink, validateTransaction,
  type FinancialCollections, type TransactionFilters,
} from '../../src/domain';
import { expectDomainError } from './expect-domain-error';

const base = localDate('2026-01-02');
const today = localDate('2026-01-05');
const createdAt = '2026-01-02T10:00:00.000Z';
const metadata = { createdAt, updatedAt: createdAt };
const first = createAccount({ id: 'account:1', name: 'Conta', openingDate: base, openingBalance: 1000, ...metadata });
const second = createAccount({ ...first, id: 'account:2', openingBalance: -200 });
const card = createCard({ id: 'card:3', accountId: first.id, name: 'Cartão', ...metadata });
const otherCard = createCard({ ...card, id: 'card:4', accountId: second.id });

const income = Transaction.create({
  id: 'transaction:5', type: 'income', source: { kind: 'account', id: first.id },
  categoryId: 'cat:salary', amount: 400, date: base, ...metadata,
}).toData();
const directExpense = Transaction.create({
  ...income, id: 'transaction:6', type: 'expense', categoryId: 'cat:transport', amount: 100,
}).toData();
const purchase = Transaction.create({
  ...directExpense, id: 'transaction:7', source: { kind: 'card', id: card.id },
  categoryId: 'cat:food', amount: 250, date: today,
}).toData();
const otherPurchase = Transaction.create({
  ...purchase, id: 'transaction:8', source: { kind: 'card', id: otherCard.id }, amount: 60,
}).toData();

function ledger(changes: Partial<FinancialCollections> = {}): FinancialCollections {
  return createFinancialCollections({
    accounts: [first, second], cards: [card, otherCard],
    transactions: [income, directExpense, purchase, otherPurchase],
    budgets: [], goals: [], goalMovements: [], ...changes,
  });
}

describe('histórico de contas e vínculo de cartões', () => {
  test.each([100, -100, 0])('preserva saldo inicial %d sem movimentações', (openingBalance) => {
    const data = ledger({ transactions: [] });
    const account = validateAccountHistory({ ...first, openingBalance }, data);
    const proposed = ledger({ accounts: [account, second], transactions: [] });
    expect(account.name).toBe(second.name);
    expect(calculateAccountBalance(proposed, account.id)).toBe(openingBalance);
    expect(calculateAccountIncome(proposed, account.id)).toBe(0);
    expect(calculateAccountExpenses(proposed, account.id)).toBe(0);
  });

  test.each([income, directExpense, purchase])('rejeita data-base posterior à transação $id', (transaction) => {
    const data = ledger({ transactions: [transaction] });
    expectDomainError(
      () => validateAccountHistory({ ...first, openingDate: '2026-01-06' }, data),
      'OPENING_DATE_CONFLICT', 'openingDate',
    );
    expect(validateAccountHistory({ ...first, openingDate: transaction.date }, data).openingDate).toBe(transaction.date);
  });

  test('considera somente movimentos da conta e permite a data do próprio movimento', () => {
    const movement = createGoalMovement({
      id: 'goal-movement:9', accountId: first.id, goalId: 'goal:10',
      kind: 'contribution', date: today, amount: 1, createdAt,
    });
    const data = ledger({ transactions: [otherPurchase], goalMovements: [movement] });
    expectDomainError(
      () => validateAccountHistory({ ...first, openingDate: '2026-01-06' }, data),
      'OPENING_DATE_CONFLICT', 'openingDate',
    );
    expect(validateAccountHistory({ ...first, openingDate: today }, data).openingDate).toBe(today);
    expect(validateAccountHistory({ ...first, openingDate: '2026-01-06' }, ledger({
      transactions: [otherPurchase], goalMovements: [{ ...movement, accountId: second.id }],
    })).openingDate).toBe('2026-01-06');
  });

  test('bloqueia mudança de conta somente no cartão com compra vinculada', () => {
    const data = ledger();
    const proposed = { ...card, accountId: second.id };
    expectDomainError(() => validateCardLink(proposed, data), 'CARD_ACCOUNT_CHANGE_BLOCKED', 'accountId');
    expect(validateCardLink({ ...card, name: 'Novo nome' }, data).accountId).toBe(first.id);
    expect(validateCardLink(proposed, ledger({ transactions: [income, otherPurchase] })).accountId).toBe(second.id);
    expect(validateCardLink({ ...proposed, id: 'card:10' }, data).accountId).toBe(second.id);
    expectDomainError(() => validateCardLink({ ...card, accountId: 'account:99' }, data), 'MISSING_REFERENCE', 'accountId');
    expect(data.cards[0]).toBe(card);
  });
});

describe('validação e filtros de transações', () => {
  test.each([income, purchase])('aceita data inclusiva para $id', (transaction) => {
    expect(validateTransaction(transaction, ledger(), today)).toEqual(transaction);
  });

  test.each(['2026-01-01', '2026-01-06'])('rejeita data da compra fora da janela (%s)', (date) => {
    expectDomainError(() => validateTransaction({ ...purchase, date }, ledger(), today), 'TRANSACTION_DATE_OUT_OF_RANGE', 'date');
  });

  test('preserva a validação da fábrica e exige que a origem exista', () => {
    const data = ledger();
    expectDomainError(() => validateTransaction({ ...income, source: purchase.source }, data, today), 'INCOMPATIBLE_SOURCE', 'source');
    expectDomainError(() => validateTransaction({ ...income, categoryId: 'cat:food' }, data, today), 'INCOMPATIBLE_CATEGORY', 'categoryId');
    expectDomainError(() => validateTransaction({ ...income, amount: 0 }, data, today), 'NON_POSITIVE_AMOUNT', 'amount');
    expectDomainError(() => validateTransaction(income, ledger({ accounts: [] }), today), 'MISSING_REFERENCE', 'source.id');
    expectDomainError(() => validateTransaction(purchase, ledger({ cards: [] }), today), 'MISSING_REFERENCE', 'source.id');
  });

  const cases: [TransactionFilters, readonly string[]][] = [
    [{ from: today }, [purchase.id, otherPurchase.id]],
    [{ to: base }, [income.id, directExpense.id]],
    [{ from: base, to: today }, [income.id, directExpense.id, purchase.id, otherPurchase.id]],
    [{ type: 'income' }, [income.id]],
    [{ categoryId: 'cat:transport' }, [directExpense.id]],
    [{ accountId: first.id }, [income.id, directExpense.id, purchase.id]],
    [{ cardId: otherCard.id }, [otherPurchase.id]],
    [{ from: today, to: today, type: 'expense', categoryId: 'cat:food', accountId: first.id, cardId: card.id }, [purchase.id]],
    [{ accountId: first.id, cardId: otherCard.id }, []],
  ];
  test.each(cases)('filtra por interseção com %j', (filters, ids) => {
    const data = ledger();
    const result = filterTransactions(data, Object.freeze(filters));
    expect(result.map(({ id }) => id)).toEqual(ids);
    expect(Object.isFrozen(result)).toBe(true);
    expect(filterTransactions(data)).toEqual(data.transactions);
    expect(data.transactions).toHaveLength(4);
  });

  test('rejeita intervalo invertido', () => {
    expectDomainError(() => filterTransactions(ledger(), { from: today, to: base }), 'INVALID_DATA', 'to');
  });
});

describe('saldos por conta e patrimônio', () => {
  test('soma receitas e despesas por conta efetiva e contabiliza cada compra uma vez', () => {
    const data = ledger();
    expect(calculateAccountIncome(data, first.id)).toBe(400);
    expect(calculateAccountExpenses(data, first.id)).toBe(350);
    expect(calculateAccountBalance(data, first.id)).toBe(1050);
    expect(calculateAccountIncome(data, second.id)).toBe(0);
    expect(calculateAccountExpenses(data, second.id)).toBe(60);
    expect(calculateAccountBalance(data, second.id)).toBe(-260);
    expect(calculateNetWorth(data)).toBe(790);
    expect(calculateNetWorth(ledger({ accounts: [], transactions: [] }))).toBe(0);
  });

  test('rejeita conta ou referência ausente em cálculos', () => {
    expectDomainError(() => calculateAccountBalance(ledger(), 'account:99'), 'MISSING_REFERENCE', 'accountId');
    expectDomainError(() => calculateNetWorth(ledger({ cards: [] })), 'MISSING_REFERENCE', 'source.id');
  });

  const max = Number.MAX_SAFE_INTEGER;
  const min = Number.MIN_SAFE_INTEGER;
  const maxIncome = Transaction.create({ ...income, amount: max }).toData();
  const extraIncome = Transaction.create({ ...income, id: 'transaction:11', amount: 2 }).toData();
  const cancelExpense = Transaction.create({ ...purchase, amount: 2 }).toData();
  const zero = createAccount({ ...first, openingBalance: 0 });

  test('devolve saldo representável mesmo quando o total de receitas isolado estoura', () => {
    const transactions = [maxIncome, extraIncome, cancelExpense];
    const data = ledger({ accounts: [zero], cards: [card], transactions });
    const reordered = ledger({ ...data, transactions: [...transactions].reverse() });
    expectDomainError(() => calculateAccountIncome(data, first.id), 'MONEY_OVERFLOW', 'amount');
    expect(calculateAccountBalance(data, first.id)).toBe(max);
    expect(calculateAccountBalance(reordered, first.id)).toBe(max);
    expect(calculateNetWorth(data)).toBe(max);
    expect(calculateNetWorth(reordered)).toBe(max);
    expect(data.transactions).toEqual(transactions);
  });

  test('consolida diretamente parcelas de contas cujos saldos individuais não cabem em number', () => {
    const accounts = [createAccount({ ...first, openingBalance: max }), createAccount({ ...second, openingBalance: min })];
    const negativeExpense = Transaction.create({ ...otherPurchase, amount: 2 }).toData();
    const transactions = [extraIncome, negativeExpense];
    const data = ledger({ accounts, transactions });
    expectDomainError(() => calculateAccountBalance(data, first.id), 'MONEY_OVERFLOW', 'amount');
    expectDomainError(() => calculateAccountBalance(data, second.id), 'MONEY_OVERFLOW', 'amount');
    expect(calculateNetWorth(data)).toBe(0);
    expect(calculateNetWorth(ledger({ accounts: [...accounts].reverse(), transactions: [...transactions].reverse() }))).toBe(0);
    expectDomainError(() => calculateNetWorth(ledger({ accounts, transactions: [maxIncome, extraIncome] })), 'MONEY_OVERFLOW', 'amount');
    expectDomainError(() => calculateNetWorth(ledger({ accounts, transactions: [
      Transaction.create({ ...directExpense, amount: max }).toData(), negativeExpense,
    ] })), 'MONEY_OVERFLOW', 'amount');
  });

  test('devolve saldo negativo representável mesmo com total de despesas fora da faixa', () => {
    const transactions = [Transaction.create({ ...directExpense, amount: max }).toData(), cancelExpense, extraIncome];
    const data = ledger({ accounts: [zero], cards: [card], transactions });
    expectDomainError(() => calculateAccountExpenses(data, first.id), 'MONEY_OVERFLOW', 'amount');
    expect(calculateAccountBalance(data, first.id)).toBe(min);
    expect(calculateNetWorth(data)).toBe(min);
  });
});
