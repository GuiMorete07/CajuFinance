import { DomainError, yearMonth, type YearMonth } from '@/domain';

export function formatBudgetPeriod(period: YearMonth) {
  return period.split('-').reverse().join('/');
}

export function parseBudgetPeriod(value: string) {
  const parts = /^(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!parts) throw new DomainError('INVALID_DATA', 'period', 'Informe o mês no formato MM/AAAA.');
  const [, month, year] = parts;
  try {
    return yearMonth(`${year}-${month}`, 'period');
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
    throw new DomainError(error.code, 'period', 'Informe um mês válido no formato MM/AAAA.');
  }
}
