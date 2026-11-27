export type DomainErrorCode =
  | 'INVALID_DATA'
  | 'NON_POSITIVE_AMOUNT'
  | 'MONEY_OVERFLOW'
  | 'INVALID_METADATA_ORDER'
  | 'ID_SEQUENCE_EXHAUSTED'
  | 'INCOMPATIBLE_CATEGORY'
  | 'INCOMPATIBLE_SOURCE';

export class DomainError extends Error {
  readonly kind: 'invalid-data' | 'invariant-violation';

  constructor(
    readonly code: DomainErrorCode,
    readonly field: string,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
    this.kind = code === 'INVALID_DATA' ? 'invalid-data' : 'invariant-violation';
  }
}

export function invalidData(field: string, message: string): never {
  throw new DomainError('INVALID_DATA', field, message);
}
