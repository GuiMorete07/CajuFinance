import { creditInvoices, creditSummary, localDate, moneyFromCents, utcTimestamp, yearMonth, type CreditCard } from '@/domain';
import { deserializeFinancialSnapshot, serializeFinancialSnapshot } from '@/persistence/financial-snapshot';
import { prepareFinancialOperation, type FinancialCommand } from '@/state/financial-actions';
import { selectFinancialReport } from '@/state/financial-report';
import { initialFinancialState, type FinancialState } from '@/state/financial-state';
import { selectAccountBalance, selectBudgetUsage, selectConsolidatedAvailableBalance, selectNetWorth } from '@/state/financial-selectors';

const today = localDate('2024-03-22');
const timestamp = utcTimestamp('2024-03-22T12:00:00.000Z', 'timestamp');
const accountId = 'account:1';
const cardId = 'card:2';
const card = { type: 'credit', name: 'Crédito', accountId, creditLimit: moneyFromCents(5000), closingDay: 20, dueDay: 5 } as const;

function prepare(state: FinancialState, command: FinancialCommand, date = today) {
  return prepareFinancialOperation(state, command, { today: date, timestamp });
}

function apply(state: FinancialState, command: FinancialCommand) {
  const result = prepare(state, command);
  if (result.status !== 'prepared') throw result.error;
  return result.action.next;
}

function setup(balance = 10000, configuration: Omit<CreditCard, 'id' | 'createdAt' | 'updatedAt'> = card) {
  const account = apply(initialFinancialState, { type: 'create', kind: 'account',
    input: { name: 'Conta de teste', openingBalance: moneyFromCents(balance), openingDate: localDate('2024-01-01') } });
  return apply(account, { type: 'create', kind: 'card', input: configuration });
}

function purchase(amount: number, date: string) {
  return { type: 'expense', amount: moneyFromCents(amount), date: localDate(date),
    categoryId: 'cat:food', source: { kind: 'card', id: cardId } } as const;
}

function buy(state: FinancialState, amount: number, date: string) {
  return apply(state, { type: 'create', kind: 'transaction', input: purchase(amount, date) });
}

function storedCard(state: FinancialState) {
  const configured = state.collections.cards[0];
  if (configured.type !== 'credit') throw new Error('Cartão de crédito esperado.');
  return configured;
}

function limits(state: FinancialState) {
  return creditSummary(storedCard(state), state.collections);
}

const pay = { type: 'pay-invoice', cardId, closingDate: localDate('2024-03-20') } as const;

test('recalcula limite em cadastro, edição e exclusão e bloqueia excesso', () => {
  let state = buy(buy(setup(), 3000, '2024-03-20'), 1500, '2024-03-21');
  expect(limits(state)).toEqual({ used: 4500, available: 500 });
  expect(prepare(state, { type: 'create', kind: 'transaction', input: purchase(501, '2024-03-22') }))
    .toMatchObject({ status: 'rejected', error: { code: 'CREDIT_LIMIT_EXCEEDED' } });
  expect(prepare(state, { type: 'update', kind: 'card', id: cardId, input: { ...card, creditLimit: moneyFromCents(4499) } }))
    .toMatchObject({ status: 'rejected', error: { code: 'CREDIT_LIMIT_EXCEEDED' } });
  state = apply(state, { type: 'update', kind: 'transaction', id: 'transaction:4', input: purchase(2000, '2024-03-21') });
  expect(limits(state)).toEqual({ used: 5000, available: 0 });
  state = apply(state, { type: 'delete', kind: 'transaction', id: 'transaction:4' });
  expect(limits(state)).toEqual({ used: 3000, available: 2000 });
});

test('debita no pagamento único, libera limite e mantém os gastos do orçamento e do relatório', () => {
  let state = buy(buy(setup(), 3000, '2024-03-20'), 1500, '2024-03-21');
  state = apply(state, { type: 'create', kind: 'budget',
    input: { categoryId: 'cat:food', period: yearMonth('2024-03'), limit: moneyFromCents(5000) } });
  expect(selectAccountBalance(state, accountId)).toBe(10000);
  expect(selectConsolidatedAvailableBalance(state)).toBe(10000);
  expect(selectNetWorth(state)).toBe(5500);

  state = apply(state, pay);
  expect(selectAccountBalance(state, accountId)).toBe(7000);
  expect(selectConsolidatedAvailableBalance(state)).toBe(7000);
  expect(selectNetWorth(state)).toBe(5500);
  expect(limits(state)).toEqual({ used: 1500, available: 3500 });
  expect(selectFinancialReport(state, {}).expenses).toBe(4500);
  expect(selectBudgetUsage(state, 'budget:5').consumed).toBe(4500);
  expect(state.collections.transactions).toHaveLength(2);
  expect(prepare(state, pay)).toMatchObject({ status: 'rejected', error: { code: 'INVOICE_ALREADY_PAID' } });
  expect(prepare(state, { type: 'delete', kind: 'transaction', id: 'transaction:3' }))
    .toMatchObject({ status: 'rejected', error: { code: 'PAID_INVOICE_IMMUTABLE' } });

  const serialized = serializeFinancialSnapshot(state);
  expect(JSON.parse(serialized).schemaVersion).toBe(2);
  const restored = deserializeFinancialSnapshot(serialized, today);
  expect(restored).toEqual(state);
  expect(creditInvoices(storedCard(restored), restored.collections, today).map(({ status }) => status)).toEqual(['open', 'paid']);
});

test('protege vínculo, ciclo de faturamento, valor confirmado e saldo disponível', () => {
  const state = buy(setup(2999), 3000, '2024-03-20');
  expect(prepare(state, pay, localDate('2024-03-20')))
    .toMatchObject({ status: 'rejected', error: { code: 'INVOICE_NOT_CLOSED' } });
  expect(prepare(state, pay)).toMatchObject({ status: 'rejected', error: { code: 'INSUFFICIENT_AVAILABLE_BALANCE' } });
  expect(prepare(state, { type: 'update', kind: 'card', id: cardId, input: { ...card, closingDay: 21 } }))
    .toMatchObject({ status: 'rejected', error: { code: 'CARD_BILLING_CHANGE_BLOCKED' } });
  expect(prepare(state, { type: 'delete', kind: 'card', id: cardId }))
    .toMatchObject({ status: 'rejected', error: { code: 'RECORD_IN_USE' } });
  const payable = buy(setup(), 3000, '2024-03-20');
  expect(prepare(payable, { ...pay, expectedAmount: moneyFromCents(2999) }))
    .toMatchObject({ status: 'rejected', error: { code: 'INVALID_INVOICE_PAYMENT' } });
});

test('inclui o dia do fechamento e ajusta dias inexistentes em mês bissexto', () => {
  const state = buy(buy(setup(10000, { ...card, closingDay: 30, dueDay: 31 }), 100, '2024-02-28'), 200, '2024-02-29');
  expect(creditInvoices(storedCard(state), state.collections, localDate('2024-04-01')))
    .toMatchObject([{ closingDate: '2024-02-29', dueDate: '2024-03-31', status: 'overdue', amount: 300 }]);
});
