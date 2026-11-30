import {
  allocateEntityId,
  deleteFinancialRecord,
  DomainError,
  invoicePaymentDetails,
  requireReference,
  validateProposedState,
  type Account,
  type Budget,
  type Card,
  type FinancialCollections,
  type EntityId,
  type Goal,
  type GoalMovement,
  type LocalDate,
  type Money,
  type TransactionData,
  type UtcTimestamp,
} from '@/domain';
import { invalidData } from '@/domain/errors/domain-error';
import { readRecord } from '@/domain/rules/input';
import type { FinancialAction } from './financial-reducer';
import { createFinancialState, type FinancialState } from './financial-state';

type EditableRecords = {
  account: Account;
  card: Card;
  transaction: TransactionData;
  budget: Budget;
  goal: Goal;
};

type EditableKind = keyof EditableRecords;
type WithoutMetadata<Record> = Record extends unknown ? Omit<Record, 'id' | 'createdAt' | 'updatedAt'> : never;
type RecordInput<Kind extends EditableKind> = WithoutMetadata<EditableRecords[Kind]>;

type RecordCommand = {
  [Kind in EditableKind]: Readonly<{ kind: Kind }> & (
    | Readonly<{ type: 'create'; input: RecordInput<Kind> }>
    | Readonly<{ type: 'update'; id: EditableRecords[Kind]['id']; input: RecordInput<Kind> }>
    | Readonly<{ type: 'delete'; id: EditableRecords[Kind]['id'] }>
  );
}[EditableKind];

export type FinancialCommand = RecordCommand | Readonly<{
  type: 'record-movement';
  input: Omit<GoalMovement, 'id' | 'createdAt' | 'date'>;
}> | Readonly<{ type: 'pay-invoice'; cardId: EntityId<'card'>; closingDate: LocalDate; expectedAmount?: Money }>;

export type FinancialOperationTime = Readonly<{ today: LocalDate; timestamp: UtcTimestamp }>;

export type FinancialPreparationResult =
  | Readonly<{ status: 'prepared'; action: FinancialAction }>
  | Readonly<{ status: 'rejected'; error: DomainError }>;

const collectionsByKind = {
  account: 'accounts',
  card: 'cards',
  transaction: 'transactions',
  budget: 'budgets',
  goal: 'goals',
} as const satisfies Record<EditableKind, keyof FinancialCollections>;

function proposeChange(state: FinancialState, command: FinancialCommand, time: FinancialOperationTime): FinancialState {
  const { collections, lastSequence } = state;
  const { today, timestamp } = time;

  if (command.type === 'pay-invoice') {
    const details = invoicePaymentDetails(collections, command.cardId, command.closingDate, today);
    if (command.expectedAmount !== undefined && command.expectedAmount !== details.amount) {
      throw new DomainError('INVALID_INVOICE_PAYMENT', 'amount', 'O valor da fatura mudou. Confira o novo total.');
    }
    const { id, sequence } = allocateEntityId('invoice-payment', lastSequence);
    const validated = validateProposedState(collections, {
      ...collections,
      invoicePayments: [...(collections.invoicePayments ?? []), { ...details, id, createdAt: timestamp }],
    }, today);
    return createFinancialState(validated, sequence);
  }

  if (command.type === 'record-movement') {
    const { id, sequence } = allocateEntityId('goal-movement', lastSequence);
    const movement = { ...readRecord(command.input, 'input'), id, createdAt: timestamp, date: today };
    const validated = validateProposedState(collections, {
      ...collections,
      goalMovements: [...collections.goalMovements, movement],
    }, today);
    return createFinancialState(validated, sequence);
  }

  if (!Object.hasOwn(collectionsByKind, command.kind)) {
    invalidData('kind', 'Informe um tipo de registro válido.');
  }
  const collection = collectionsByKind[command.kind];
  if (command.type === 'delete') {
    return createFinancialState(deleteFinancialRecord(collections, collection, command.id, today), lastSequence);
  }

  const records: readonly EditableRecords[EditableKind][] = collections[collection];
  if (command.type === 'create') {
    const input = readRecord(command.input, 'input');
    const { id, sequence } = allocateEntityId(command.kind, lastSequence);
    const record = { ...input, id, createdAt: timestamp, updatedAt: timestamp };
    const validated = validateProposedState(collections, {
      ...collections,
      [collection]: [...records, record],
    }, today);
    return createFinancialState(validated, sequence);
  }

  if (command.type === 'update') {
    const input = readRecord(command.input, 'input');
    const existing = requireReference(records, command.id, 'id', 'O registro informado não existe.');
    const replacement = { ...input, id: existing.id, createdAt: existing.createdAt, updatedAt: timestamp };
    const validated = validateProposedState(collections, {
      ...collections,
      [collection]: records.map((record) => record === existing ? replacement : record),
    }, today);
    return createFinancialState(validated, lastSequence);
  }

  return invalidData('type', 'Informe uma operação financeira válida.');
}

/**
 * Prepara uma transição interna a partir de um estado já aceito.
 * A camada que despacha deve expor comandos e confirmar a aplicação separadamente.
 */
export function prepareFinancialOperation(
  state: FinancialState,
  command: FinancialCommand,
  time: FinancialOperationTime,
): FinancialPreparationResult {
  try {
    const next = proposeChange(state, command, time);
    return { status: 'prepared', action: Object.freeze({ type: 'commit', previous: state, next }) };
  } catch (error) {
    if (error instanceof DomainError) return { status: 'rejected', error };
    throw error;
  }
}
