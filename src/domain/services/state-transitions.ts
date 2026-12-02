import { DomainError } from '../errors/domain-error';
import type { LocalDate } from '../models/dates';
import type { GoalMovement } from '../models/goal';
import type { EntityId } from '../models/identifiers';
import type { EditableFinancialCollection, FinancialCollections } from './collections';
import { validateCardLink } from './account-and-card-validation';
import { hasActiveGoalReserve, validateGoalMovement } from './goals';
import { findRecordById, requireReference } from './references';
import { assertFinancialState, readFinancialCollections } from './state-validation';

function assertDeletionsAllowed(current: FinancialCollections, proposed: FinancialCollections): void {
  for (const { id } of current.accounts) {
    if (findRecordById(proposed.accounts, id)) continue;
    if (current.cards.some(({ accountId }) => accountId === id)
      || current.transactions.some(({ source }) => source.kind === 'account' && source.id === id)
      || current.goalMovements.some(({ accountId }) => accountId === id)) {
      throw new DomainError('RECORD_IN_USE', 'accountId', 'A conta possui registros vinculados.');
    }
  }
  for (const { id } of current.cards) {
    if (findRecordById(proposed.cards, id)) continue;
    if (current.transactions.some(({ source }) => source.kind === 'card' && source.id === id)) {
      throw new DomainError('RECORD_IN_USE', 'cardId', 'O cartão possui compras vinculadas.');
    }
  }
  for (const { id } of current.goals) {
    if (findRecordById(proposed.goals, id)) continue;
    if (hasActiveGoalReserve(current, id)) {
      throw new DomainError(
        'RECORD_IN_USE', 'goalId',
        'Resgate todo o valor reservado em cada conta na tela Movimentos antes de excluir a meta.',
      );
    }
  }
}

function sameMovement(previous: GoalMovement, proposed: GoalMovement): boolean {
  return previous.accountId === proposed.accountId && previous.goalId === proposed.goalId
    && previous.kind === proposed.kind && previous.amount === proposed.amount
    && previous.date === proposed.date && previous.createdAt === proposed.createdAt;
}

/** O estado atual vem de uma validação anterior. A proposta é uma operação sem efeitos colaterais. */
export function validateProposedState(
  current: FinancialCollections, proposal: unknown, today: LocalDate,
): FinancialCollections {
  const validated = readFinancialCollections(proposal);
  assertDeletionsAllowed(current, validated);
  for (const payment of current.invoicePayments ?? []) {
    const next = findRecordById(validated.invoicePayments ?? [], payment.id);
    if (!next || next.cardId !== payment.cardId || next.accountId !== payment.accountId
      || next.closingDate !== payment.closingDate || next.date !== payment.date
      || next.amount !== payment.amount || next.createdAt !== payment.createdAt) {
      throw new DomainError('PAID_INVOICE_IMMUTABLE', 'closingDate', 'O pagamento registrado é imutável.');
    }
  }
  for (const movement of current.goalMovements) {
    const next = findRecordById(validated.goalMovements, movement.id);
    if (!next && !findRecordById(validated.goals, movement.goalId)) continue;
    if (!next || !sameMovement(movement, next)) {
      throw new DomainError('IMMUTABLE_GOAL_MOVEMENT', 'id', 'Use um movimento compensatório para corrigir o histórico.');
    }
  }

  const previousLinks = { ...current, accounts: validated.accounts };
  for (const card of validated.cards) validateCardLink(card, previousLinks);
  assertFinancialState(validated, today);

  const acceptedMovements = current.goalMovements.filter(({ goalId }) => findRecordById(validated.goals, goalId));
  const newMovements = validated.goalMovements.filter(({ id }) => !findRecordById(current.goalMovements, id));
  // A sequência aprovada dos IDs determina a ordem das propostas no lote.
  newMovements.sort((a, b) => Number(a.id.split(':')[1]) - Number(b.id.split(':')[1]));
  for (const movement of newMovements) {
    acceptedMovements.push(validateGoalMovement(movement, { ...validated, goalMovements: acceptedMovements }, today));
  }
  return validated;
}

export function deleteFinancialRecord(
  current: FinancialCollections, collection: EditableFinancialCollection, id: EntityId, today: LocalDate,
): FinancialCollections {
  const records: readonly Readonly<{ id: EntityId }>[] = current[collection];
  requireReference(records, id, 'id', 'O registro informado não existe.');
  return validateProposedState(current, {
    ...current,
    [collection]: records.filter((record) => record.id !== id),
    ...(collection === 'goals' ? {
      goalMovements: current.goalMovements.filter(({ goalId }) => goalId !== id),
    } : {}),
  }, today);
}
