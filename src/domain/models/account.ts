import { invalidData } from '../errors/domain-error';
import { readName, readRecord } from '../rules/input';
import { localDate, type LocalDate } from './dates';
import { entityId, type EntityId } from './identifiers';
import { readRecordMetadata, type RecordMetadata } from './metadata';
import { moneyFromCents, type Money } from './money';

export const accountTypeLabels = Object.freeze({
  checking: 'Conta corrente',
  savings: 'Poupança',
  wallet: 'Carteira',
  other: 'Outra',
} as const);
export type AccountType = keyof typeof accountTypeLabels;

function isAccountType(value: unknown): value is AccountType {
  return typeof value === 'string' && Object.hasOwn(accountTypeLabels, value);
}

export type Account = RecordMetadata & Readonly<{
  id: EntityId<'account'>;
  name: string;
  openingBalance: Money;
  openingDate: LocalDate;
  type?: AccountType;
}>;

export function createAccount(input: unknown): Account {
  const record = readRecord(input, 'account');
  const { type } = record;
  if (type !== undefined && !isAccountType(type)) {
    invalidData('type', 'Selecione um tipo de conta válido.');
  }
  return Object.freeze({
    id: entityId(record.id, 'account'),
    name: readName(record.name),
    openingBalance: moneyFromCents(record.openingBalance, 'openingBalance'),
    openingDate: localDate(record.openingDate, 'openingDate'),
    ...(type === undefined ? {} : { type }),
    ...readRecordMetadata(record),
  });
}
