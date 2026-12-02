import { DomainError } from '../errors/domain-error';
import type { CreditCard } from '../models/card';
import { localDate, type LocalDate } from '../models/dates';
import type { EntityId } from '../models/identifiers';
import type { InvoicePayment } from '../models/invoice-payment';
import type { TransactionData } from '../models/transaction';
import type { FinancialCollections } from './collections';
import { availableBalanceCents } from './goals';
import { moneyFromExactCents } from './money-aggregation';
import { requireReference } from './references';

type CreditCollections = Pick<FinancialCollections, 'transactions' | 'invoicePayments'>;
type BillingDays = Pick<CreditCard, 'closingDay' | 'dueDay'>;
type InvoiceStatus = 'open' | 'closed' | 'overdue' | 'paid';

function billingDate(year: number, month: number, day: number): LocalDate {
  const end = new Date(0);
  end.setUTCFullYear(year, month, 0);
  month = end.getUTCMonth() + 1;
  year = end.getUTCFullYear();
  return localDate(`${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(Math.min(day, end.getUTCDate())).padStart(2, '0')}`);
}

export function invoiceClosingDate(date: LocalDate, card: BillingDays): LocalDate {
  const [year, month] = date.split('-').map(Number);
  const closing = billingDate(year, month, card.closingDay);
  return date <= closing ? closing : billingDate(year, month + 1, card.closingDay);
}

function invoiceDueDate(closingDate: LocalDate, card: BillingDays) {
  const [year, month] = closingDate.split('-').map(Number);
  const due = billingDate(year, month, card.dueDay);
  return due > closingDate ? due : billingDate(year, month + 1, card.dueDay);
}

function creditActivity(card: CreditCard, collections: CreditCollections) {
  const grouped = new Map<LocalDate, { amount: bigint; purchases: TransactionData[] }>();
  for (const transaction of collections.transactions) {
    if (transaction.source.kind !== 'card' || transaction.source.id !== card.id) continue;
    const closingDate = invoiceClosingDate(transaction.date, card);
    const invoice = grouped.get(closingDate) ?? { amount: 0n, purchases: [] };
    invoice.amount += BigInt(transaction.amount);
    invoice.purchases.push(transaction);
    grouped.set(closingDate, invoice);
  }
  const paid = new Map<LocalDate, InvoicePayment>();
  for (const payment of collections.invoicePayments ?? []) {
    if (payment.cardId !== card.id) continue;
    if (paid.has(payment.closingDate)) throw new DomainError('INVOICE_ALREADY_PAID', 'closingDate', 'A fatura já está paga.');
    paid.set(payment.closingDate, payment);
  }
  return { grouped, paid };
}

function usedCredit(grouped: ReturnType<typeof creditActivity>['grouped'], paid: ReturnType<typeof creditActivity>['paid']) {
  let used = 0n;
  for (const [closingDate, invoice] of grouped) {
    if (!paid.has(closingDate)) used += invoice.amount;
  }
  return used;
}

export function creditSummary(card: CreditCard, collections: CreditCollections) {
  const { grouped, paid } = creditActivity(card, collections);
  const used = usedCredit(grouped, paid);
  return { used: moneyFromExactCents(used), available: moneyFromExactCents(BigInt(card.creditLimit) - used) };
}

export function creditInvoices(card: CreditCard, collections: CreditCollections, today: LocalDate) {
  const { grouped, paid } = creditActivity(card, collections);
  return [...grouped].sort(([first], [second]) => second.localeCompare(first)).map(([closingDate, invoice]) => {
    const dueDate = invoiceDueDate(closingDate, card);
    const payment = paid.get(closingDate);
    const status: InvoiceStatus = payment ? 'paid' : today > dueDate ? 'overdue' : today > closingDate ? 'closed' : 'open';
    return { closingDate, dueDate, status, payment, amount: moneyFromExactCents(invoice.amount), purchases: invoice.purchases };
  });
}

export function assertCreditState(collections: FinancialCollections) {
  for (const payment of collections.invoicePayments ?? []) {
    const card = requireReference(collections.cards, payment.cardId, 'cardId', 'O cartão da fatura não existe.');
    if (card.type !== 'credit' || card.accountId !== payment.accountId || payment.date <= payment.closingDate) {
      throw new DomainError('INVALID_INVOICE_PAYMENT', 'closingDate', 'O pagamento da fatura é inválido.');
    }
  }
  for (const card of collections.cards) {
    if (card.type !== 'credit') continue;
    const { grouped, paid } = creditActivity(card, collections);
    for (const closingDate of grouped.keys()) invoiceDueDate(closingDate, card);
    for (const [closingDate, payment] of paid) {
      if (grouped.get(closingDate)?.amount !== BigInt(payment.amount)) {
        throw new DomainError('PAID_INVOICE_IMMUTABLE', 'closingDate', 'As compras de uma fatura paga não podem alterar seu total.');
      }
    }
    if (usedCredit(grouped, paid) > BigInt(card.creditLimit)) {
      throw new DomainError('CREDIT_LIMIT_EXCEEDED', 'amount', 'O valor supera o limite de crédito disponível.');
    }
  }
}

export function invoicePaymentDetails(
  collections: FinancialCollections, cardId: EntityId<'card'>, closingDate: LocalDate, today: LocalDate,
) {
  const card = requireReference(collections.cards, cardId, 'cardId', 'O cartão informado não existe.');
  if (card.type !== 'credit') throw new DomainError('INVALID_INVOICE_PAYMENT', 'cardId', 'Selecione um cartão de crédito.');
  const invoice = creditInvoices(card, collections, today).find((item) => item.closingDate === closingDate);
  if (!invoice) throw new DomainError('INVALID_INVOICE_PAYMENT', 'closingDate', 'A fatura informada não existe.');
  if (invoice.payment) throw new DomainError('INVOICE_ALREADY_PAID', 'closingDate', 'A fatura já está paga.');
  if (invoice.status === 'open') throw new DomainError('INVOICE_NOT_CLOSED', 'closingDate', 'Aguarde o fechamento da fatura.');
  if (availableBalanceCents(collections, card.accountId) < BigInt(invoice.amount)) {
    throw new DomainError('INSUFFICIENT_AVAILABLE_BALANCE', 'amount', 'O saldo disponível da conta não cobre a fatura.');
  }
  return { cardId, accountId: card.accountId, closingDate, date: today, amount: invoice.amount };
}
