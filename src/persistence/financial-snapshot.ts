import { validateFinancialState, type FinancialCollections, type LocalDate } from '@/domain';
import { readRecord } from '@/domain/rules/input';
import { createFinancialState, type FinancialState } from '@/state/financial-state';

const LEGACY_SCHEMA_VERSION = 1;
export const FINANCIAL_SCHEMA_VERSION = 2;

export type FinancialSnapshotErrorCode =
  | 'INVALID_JSON'
  | 'INVALID_ENVELOPE'
  | 'INVALID_VERSION'
  | 'UNSUPPORTED_VERSION'
  | 'INVALID_SEQUENCE';

export class FinancialSnapshotError extends Error {
  constructor(readonly code: FinancialSnapshotErrorCode, readonly field: string, message: string) {
    super(message);
    this.name = 'FinancialSnapshotError';
  }
}

function readSequence(value: unknown, collections: FinancialCollections): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new FinancialSnapshotError('INVALID_SEQUENCE', 'lastSequence', 'A sequência financeira é inválida.');
  }

  // Os IDs já passaram pelas fábricas do domínio.
  const used = new Set<number>();
  for (const collection of Object.values(collections)) {
    for (const { id } of collection) {
      const suffix = Number(id.slice(id.indexOf(':') + 1));
      if (suffix > value) {
        throw new FinancialSnapshotError('INVALID_SEQUENCE', 'lastSequence', 'A sequência é menor que um identificador emitido.');
      }
      if (used.has(suffix)) {
        throw new FinancialSnapshotError('INVALID_SEQUENCE', 'id', 'Há sufixos duplicados na sequência financeira.');
      }
      used.add(suffix);
    }
  }
  return value;
}

/** Serializa um estado imutável produzido pelo fluxo validado do aplicativo. */
export function serializeFinancialSnapshot({ collections, lastSequence }: FinancialState): string {
  const { accounts, cards, transactions, budgets, goals, goalMovements, invoicePayments } = collections;
  return JSON.stringify({
    schemaVersion: cards.some(({ type }) => type === 'credit') ? FINANCIAL_SCHEMA_VERSION : LEGACY_SCHEMA_VERSION,
    lastSequence,
    accounts,
    cards,
    transactions,
    budgets,
    goals,
    goalMovements,
    ...(invoicePayments?.length ? { invoicePayments } : {}),
  });
}

/** Campos desconhecidos são ignorados no envelope e nas entidades reconstruídas. */
export function deserializeFinancialSnapshot(content: string, today: LocalDate): FinancialState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    // O erro nativo do parser pode conter trechos dos dados financeiros.
    throw new FinancialSnapshotError('INVALID_JSON', 'snapshot', 'O conteúdo financeiro não é um JSON válido.');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new FinancialSnapshotError('INVALID_ENVELOPE', 'snapshot', 'O snapshot financeiro deve ser um objeto.');
  }

  const envelope = readRecord(parsed, 'snapshot');
  const { schemaVersion, lastSequence } = envelope;
  if (typeof schemaVersion !== 'number' || !Number.isSafeInteger(schemaVersion) || schemaVersion < 1) {
    throw new FinancialSnapshotError('INVALID_VERSION', 'schemaVersion', 'A versão do snapshot está ausente ou é inválida.');
  }
  if (schemaVersion !== FINANCIAL_SCHEMA_VERSION && schemaVersion !== LEGACY_SCHEMA_VERSION) {
    throw new FinancialSnapshotError('UNSUPPORTED_VERSION', 'schemaVersion', 'A versão do snapshot financeiro não é suportada.');
  }

  const state = validateRestoredFinancialState(envelope, lastSequence, today);
  if (schemaVersion === LEGACY_SCHEMA_VERSION && state.collections.cards.some(({ type }) => type === 'credit')) {
    throw new FinancialSnapshotError('INVALID_VERSION', 'schemaVersion', 'Cartões de crédito exigem o snapshot versão 2.');
  }
  return state;
}

export function validateRestoredFinancialState(input: unknown, sequence: unknown, today: LocalDate): FinancialState {
  const collections = validateFinancialState(input, today);
  return createFinancialState(collections, readSequence(sequence, collections));
}
