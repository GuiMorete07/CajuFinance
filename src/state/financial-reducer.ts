import type { FinancialState } from './financial-state';

/** Transição interna cujo próximo estado foi preparado com createFinancialState. */
export type FinancialAction = Readonly<{
  type: 'commit';
  previous: FinancialState;
  next: FinancialState;
}>;

export function financialReducer(state: FinancialState, action: FinancialAction): FinancialState {
  if (action.previous !== state) return state;

  const { collections, lastSequence } = action.next;
  if (!Number.isSafeInteger(lastSequence) || lastSequence < state.lastSequence) return state;
  if (collections === state.collections && lastSequence === state.lastSequence) return state;

  return action.next;
}
