import { DomainError, invalidData } from '../errors/domain-error';

export const transactionTypes = ['income', 'expense'] as const;
export type TransactionType = (typeof transactionTypes)[number];
export type CategoryId = `cat:${string}`;
export type Category = Readonly<{ id: CategoryId; name: string; type: TransactionType }>;

function category<Id extends CategoryId>(id: Id, name: string, type: TransactionType) {
  return Object.freeze({ id, name, type });
}

export const categories: readonly Category[] = Object.freeze([
  category('cat:salary', 'Salário', 'income'),
  category('cat:self-employment', 'Trabalho autônomo', 'income'),
  category('cat:earnings', 'Rendimentos', 'income'),
  category('cat:reimbursements', 'Reembolsos', 'income'),
  category('cat:other-income', 'Outras receitas', 'income'),
  category('cat:food', 'Alimentação', 'expense'),
  category('cat:housing', 'Moradia', 'expense'),
  category('cat:transport', 'Transporte', 'expense'),
  category('cat:health', 'Saúde', 'expense'),
  category('cat:education', 'Educação', 'expense'),
  category('cat:leisure', 'Lazer', 'expense'),
  category('cat:shopping', 'Compras', 'expense'),
  category('cat:services', 'Serviços e assinaturas', 'expense'),
  category('cat:other-expenses', 'Outras despesas', 'expense'),
]);

export function categoryIdForType(value: unknown, type: TransactionType): CategoryId {
  const match = categories.find(({ id }) => id === value);
  if (!match) invalidData('categoryId', 'Selecione uma categoria do catálogo.');
  if (match.type !== type) {
    throw new DomainError('INCOMPATIBLE_CATEGORY', 'categoryId', 'A categoria não corresponde ao tipo do lançamento.');
  }
  return match.id;
}
