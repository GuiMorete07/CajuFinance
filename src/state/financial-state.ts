import { createFinancialCollections, type FinancialCollections } from '@/domain';

export type FinancialState = Readonly<{
  collections: FinancialCollections;
  lastSequence: number;
}>;

/** Empacota coleções imutáveis já validadas pelo domínio. */
export function createFinancialState(collections: FinancialCollections, lastSequence: number): FinancialState {
  return Object.freeze({ collections, lastSequence });
}

export const initialFinancialState = createFinancialState(
  createFinancialCollections({
    accounts: [],
    cards: [],
    transactions: [],
    budgets: [],
    goals: [],
    goalMovements: [],
  }),
  0,
);
