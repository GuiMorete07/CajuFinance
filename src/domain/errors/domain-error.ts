export type DomainErrorCode =
  | 'INVALID_DATA'
  | 'NON_POSITIVE_AMOUNT'
  | 'MONEY_OVERFLOW'
  | 'INVALID_METADATA_ORDER'
  | 'ID_SEQUENCE_EXHAUSTED'
  | 'INCOMPATIBLE_CATEGORY'
  | 'INCOMPATIBLE_SOURCE'
  | 'DUPLICATE_ID'
  | 'MISSING_REFERENCE'
  | 'TRANSACTION_DATE_OUT_OF_RANGE'
  | 'OPENING_DATE_CONFLICT'
  | 'CARD_ACCOUNT_CHANGE_BLOCKED'
  | 'CARD_BILLING_CHANGE_BLOCKED'
  | 'CREDIT_LIMIT_EXCEEDED'
  | 'INVOICE_ALREADY_PAID'
  | 'INVOICE_NOT_CLOSED'
  | 'INVALID_INVOICE_PAYMENT'
  | 'PAID_INVOICE_IMMUTABLE'
  | 'DUPLICATE_BUDGET_PERIOD'
  | 'GOAL_MOVEMENT_DATE_OUT_OF_RANGE'
  | 'NEGATIVE_GOAL_RESERVE'
  | 'INSUFFICIENT_AVAILABLE_BALANCE'
  | 'INSUFFICIENT_GOAL_RESERVE'
  | 'UNCOVERED_ACCOUNT_RESERVE'
  | 'RECORD_IN_USE'
  | 'IMMUTABLE_GOAL_MOVEMENT';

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
