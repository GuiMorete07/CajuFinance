import { readName, readOneOf, readRecord } from '../rules/input';
import { localDate, type LocalDate } from './dates';
import { entityId, type EntityId } from './identifiers';
import { readCreationMetadata, readRecordMetadata, type CreationMetadata, type RecordMetadata } from './metadata';
import { positiveMoney, type Money } from './money';

export type Goal = RecordMetadata & Readonly<{
  id: EntityId<'goal'>;
  name: string;
  targetAmount: Money;
  dueDate?: LocalDate;
}>;

const movementKinds = ['contribution', 'withdrawal'] as const;
export type GoalMovementKind = (typeof movementKinds)[number];

export type GoalMovement = CreationMetadata & Readonly<{
  id: EntityId<'goal-movement'>;
  goalId: EntityId<'goal'>;
  accountId: EntityId<'account'>;
  kind: GoalMovementKind;
  amount: Money;
  date: LocalDate;
}>;

export function createGoal(input: unknown): Goal {
  const record = readRecord(input, 'goal');
  return Object.freeze({
    id: entityId(record.id, 'goal'),
    name: readName(record.name),
    targetAmount: positiveMoney(record.targetAmount, 'targetAmount'),
    ...(record.dueDate === undefined ? {} : { dueDate: localDate(record.dueDate, 'dueDate') }),
    ...readRecordMetadata(record),
  });
}

export function createGoalMovement(input: unknown): GoalMovement {
  const record = readRecord(input, 'goalMovement');
  return Object.freeze({
    id: entityId(record.id, 'goal-movement'),
    goalId: entityId(record.goalId, 'goal', 'goalId'),
    accountId: entityId(record.accountId, 'account', 'accountId'),
    kind: readOneOf(record.kind, movementKinds, 'kind'),
    amount: positiveMoney(record.amount),
    date: localDate(record.date),
    ...readCreationMetadata(record),
  });
}
