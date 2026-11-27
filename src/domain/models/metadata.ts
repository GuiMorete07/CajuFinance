import { DomainError } from '../errors/domain-error';
import { utcTimestamp, type UtcTimestamp } from './dates';

export type CreationMetadata = Readonly<{ createdAt: UtcTimestamp }>;
export type RecordMetadata = CreationMetadata & Readonly<{ updatedAt: UtcTimestamp }>;

export function readCreationMetadata(record: Record<string, unknown>): CreationMetadata {
  return { createdAt: utcTimestamp(record.createdAt, 'createdAt') };
}

export function readRecordMetadata(record: Record<string, unknown>): RecordMetadata {
  const { createdAt } = readCreationMetadata(record);
  const updatedAt = utcTimestamp(record.updatedAt, 'updatedAt');
  if (updatedAt < createdAt) {
    throw new DomainError(
      'INVALID_METADATA_ORDER',
      'updatedAt',
      'A atualização não pode ser anterior à criação.',
    );
  }
  return { createdAt, updatedAt };
}
