import { DomainError } from '../errors/domain-error';
import { localDate, type LocalDate } from '../models/dates';
import { createGoal, createGoalMovement, type Goal, type GoalMovement } from '../models/goal';
import type { EntityId } from '../models/identifiers';
import type { Money } from '../models/money';
import { accountBalanceCents, consolidatedCashCents } from './balances';
import type { FinancialCollections } from './collections';
import { moneyFromExactCents, utilizationPercentOf } from './money-aggregation';
import { findRecordById, requireReference, resolveGoalMovementReferences } from './references';

type ReserveCollections = Pick<FinancialCollections, 'accounts' | 'cards' | 'transactions' | 'goalMovements' | 'invoicePayments'>;

function reserveGroups(
  movements: readonly GoalMovement[],
  scope: 'accountId' | 'goalId',
  id: EntityId<'account' | 'goal'>,
): ReadonlyMap<EntityId<'account' | 'goal'>, bigint> {
  const other = scope === 'accountId' ? 'goalId' : 'accountId';
  const groups = new Map<EntityId<'account' | 'goal'>, bigint>();
  for (const movement of movements) {
    if (movement[scope] !== id) continue;
    const amount = BigInt(movement.amount);
    const delta = movement.kind === 'contribution' ? amount : -amount;
    const key = movement[other];
    groups.set(key, (groups.get(key) ?? 0n) + delta);
  }
  for (const reserve of groups.values()) {
    if (reserve < 0n) {
      throw new DomainError('NEGATIVE_GOAL_RESERVE', 'amount', 'A reserva da conta para a meta não pode ser negativa.');
    }
  }
  return groups;
}

function totalReserve(groups: ReadonlyMap<EntityId<'account' | 'goal'>, bigint>): bigint {
  let total = 0n;
  for (const reserve of groups.values()) total += reserve;
  return total;
}

export function hasActiveGoalReserve(
  collections: Pick<FinancialCollections, 'goalMovements'>,
  goalId: EntityId<'goal'>,
): boolean {
  for (const reserve of reserveGroups(collections.goalMovements, 'goalId', goalId).values()) {
    if (reserve > 0n) return true;
  }
  return false;
}

function assertCoverage(balance: bigint, reserved: bigint): void {
  if (reserved > 0n && balance < reserved) {
    throw new DomainError('UNCOVERED_ACCOUNT_RESERVE', 'accountId', 'O saldo da conta não cobre suas reservas ativas.');
  }
}

export { createGoal as validateGoal };

export function calculateGoalReserve(
  collections: Pick<FinancialCollections, 'accounts' | 'goals' | 'goalMovements'>,
  accountId: EntityId<'account'>,
  goalId: EntityId<'goal'>,
): Money {
  requireReference(collections.accounts, accountId, 'accountId', 'A conta informada não existe.');
  requireReference(collections.goals, goalId, 'goalId', 'A meta informada não existe.');
  return moneyFromExactCents(reserveGroups(collections.goalMovements, 'accountId', accountId).get(goalId) ?? 0n);
}

export function calculateAccountReserve(
  collections: Pick<FinancialCollections, 'accounts' | 'goalMovements'>,
  accountId: EntityId<'account'>,
): Money {
  requireReference(collections.accounts, accountId, 'accountId', 'A conta informada não existe.');
  return moneyFromExactCents(totalReserve(reserveGroups(collections.goalMovements, 'accountId', accountId)));
}

export function calculateAvailableBalance(collections: ReserveCollections, accountId: EntityId<'account'>): Money {
  return moneyFromExactCents(availableBalanceCents(collections, accountId));
}

export function availableBalanceCents(collections: ReserveCollections, accountId: EntityId<'account'>): bigint {
  const balance = accountBalanceCents(collections, accountId);
  const reserved = totalReserve(reserveGroups(collections.goalMovements, 'accountId', accountId));
  return balance - reserved;
}

function consolidatedReserveCents(collections: Pick<ReserveCollections, 'accounts' | 'goalMovements'>): bigint {
  let reserved = 0n;
  for (const { id } of collections.accounts) {
    reserved += totalReserve(reserveGroups(collections.goalMovements, 'accountId', id));
  }
  return reserved;
}

export function calculateConsolidatedReserve(collections: Pick<ReserveCollections, 'accounts' | 'goalMovements'>): Money {
  return moneyFromExactCents(consolidatedReserveCents(collections));
}

export function calculateConsolidatedAvailableBalance(collections: ReserveCollections): Money {
  return moneyFromExactCents(consolidatedCashCents(collections) - consolidatedReserveCents(collections));
}

export function assertAccountReserveCoverage(collections: ReserveCollections, accountId: EntityId<'account'>): void {
  const balance = accountBalanceCents(collections, accountId);
  const reserved = totalReserve(reserveGroups(collections.goalMovements, 'accountId', accountId));
  assertCoverage(balance, reserved);
}

export type GoalProgress = Readonly<{
  accumulated: Money;
  remaining: Money;
  utilizationPercent: number;
  completed: boolean;
}>;

export function calculateGoalProgress(
  goal: Goal,
  collections: Pick<FinancialCollections, 'goalMovements'>,
): GoalProgress {
  const accumulated = totalReserve(reserveGroups(collections.goalMovements, 'goalId', goal.id));
  const target = BigInt(goal.targetAmount);
  const completed = accumulated >= target;
  return Object.freeze({
    accumulated: moneyFromExactCents(accumulated),
    remaining: moneyFromExactCents(completed ? 0n : target - accumulated),
    utilizationPercent: utilizationPercentOf(accumulated, target),
    completed,
  });
}

export function validateGoalMovement(
  input: unknown,
  collections: ReserveCollections & Pick<FinancialCollections, 'goals'>,
  today: LocalDate,
): GoalMovement {
  const currentDate = localDate(today, 'today');
  const movement = createGoalMovement(input);
  if (findRecordById(collections.goalMovements, movement.id)) {
    throw new DomainError('DUPLICATE_ID', 'id', 'Movimentos registrados são imutáveis. Use um movimento compensatório.');
  }
  const { account } = resolveGoalMovementReferences(movement, collections);
  if (movement.date !== currentDate || movement.date < account.openingDate) {
    throw new DomainError('GOAL_MOVEMENT_DATE_OUT_OF_RANGE', 'date', 'Use a data atual, a partir da data-base da conta.');
  }

  const groups = reserveGroups(collections.goalMovements, 'accountId', account.id);
  const reserved = totalReserve(groups);
  const balance = accountBalanceCents(collections, account.id);
  const amount = BigInt(movement.amount);

  if (movement.kind === 'contribution') {
    if (amount > balance - reserved) {
      throw new DomainError('INSUFFICIENT_AVAILABLE_BALANCE', 'amount', 'O valor supera o saldo disponível da conta.');
    }
  } else {
    if (amount > (groups.get(movement.goalId) ?? 0n)) {
      throw new DomainError('INSUFFICIENT_GOAL_RESERVE', 'amount', 'O valor supera a reserva desta conta para a meta.');
    }
    assertCoverage(balance, reserved - amount);
  }
  return movement;
}
