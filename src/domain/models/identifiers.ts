import { DomainError, invalidData } from '../errors/domain-error';

const entityKinds = ['account', 'card', 'transaction', 'budget', 'goal', 'goal-movement', 'invoice-payment'] as const;

export type EntityKind = (typeof entityKinds)[number];
export type EntityId<Kind extends EntityKind = EntityKind> = `${Kind}:${number}`;

function isEntityId<Kind extends EntityKind>(value: unknown, kind: Kind): value is EntityId<Kind> {
  if (typeof value !== 'string' || !value.startsWith(kind + ':')) return false;
  const suffix = value.slice(kind.length + 1);
  const sequence = Number(suffix);
  return Number.isSafeInteger(sequence) && sequence > 0 && String(sequence) === suffix;
}

export function entityId<Kind extends EntityKind>(
  value: unknown,
  kind: Kind,
  field = 'id',
): EntityId<Kind> {
  if (!entityKinds.includes(kind)) invalidData('kind', 'Informe um tipo de registro válido.');
  if (!isEntityId(value, kind)) invalidData(field, 'Informe um identificador válido para este registro.');
  return value;
}

export function allocateEntityId<Kind extends EntityKind>(kind: Kind, lastSequence: number) {
  if (!entityKinds.includes(kind)) invalidData('kind', 'Informe um tipo de registro válido.');
  if (!Number.isSafeInteger(lastSequence) || lastSequence < 0) {
    invalidData('sequence', 'A sequência de identificadores é inválida.');
  }
  if (lastSequence === Number.MAX_SAFE_INTEGER) {
    throw new DomainError('ID_SEQUENCE_EXHAUSTED', 'sequence', 'A sequência de identificadores atingiu o limite.');
  }
  const sequence = lastSequence + 1;
  return { id: entityId(`${kind}:${sequence}`, kind), sequence } as const;
}
