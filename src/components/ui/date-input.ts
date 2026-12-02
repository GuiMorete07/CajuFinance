import { DomainError, localDate, type LocalDate } from '@/domain';

export function dateInputValue(date: string) {
  return date.split('-').reverse().join('/');
}

export function parseCivilDate(value: string, field: string) {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!parts) throw new DomainError('INVALID_DATA', field, 'Informe a data no formato DD/MM/AAAA.');
  const [, day, month, year] = parts;
  try {
    return localDate(`${year}-${month}-${day}`, field);
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
    throw new DomainError(error.code, field, 'Informe uma data válida no formato DD/MM/AAAA.');
  }
}

export function maskDateInput(value: string, previous: string, withDay: boolean) {
  // Let a backspace at the end remove the separator before reformatting.
  if (previous === `${value}/`) return value;
  const digits = value.replace(/\D/g, '');
  // Preserve an overlong draft so submitting it cannot save a different date.
  if (digits.length > (withDay ? 8 : 6)) return value;
  return withDay
    ? digits.replace(/^(\d{2})(\d{2})?/, (_, day, month) => month ? `${day}/${month}/` : `${day}/`)
    : digits.replace(/^(\d{2})/, '$1/');
}

export function pickerDate(value: LocalDate, time: 'start' | 'noon' | 'end' = 'noon') {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setHours(12, 0, 0, 0);
  date.setFullYear(year, month - 1, day);
  if (time === 'start') date.setHours(0, 0, 0, 0);
  if (time === 'end') date.setHours(23, 59, 59, 999);
  return date;
}
