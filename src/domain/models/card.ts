import { readName, readRecord } from '../rules/input';
import { entityId, type EntityId } from './identifiers';
import { readRecordMetadata, type RecordMetadata } from './metadata';

export type Card = RecordMetadata & Readonly<{
  id: EntityId<'card'>;
  name: string;
  accountId: EntityId<'account'>;
}>;

export function createCard(input: unknown): Card {
  const record = readRecord(input, 'card');
  return Object.freeze({
    id: entityId(record.id, 'card'),
    name: readName(record.name),
    accountId: entityId(record.accountId, 'account', 'accountId'),
    ...readRecordMetadata(record),
  });
}
