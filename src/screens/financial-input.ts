import { DomainError, localDate, type Money } from '@/domain';

export function dateInputValue(date: string) {
  return date.split('-').reverse().join('/');
}

export function parseCivilDate(value: string, field: string) {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!parts) throw new DomainError('INVALID_DATA', field, 'Informe a data no formato DD/MM/AAAA.');
  const [, day, month, year] = parts;
  return localDate(`${year}-${month}-${day}`, field);
}

export function moneyInputValue(cents: Money) {
  const digits = String(Math.abs(cents)).padStart(3, '0');
  return `${cents < 0 ? '-' : ''}${digits.slice(0, -2)},${digits.slice(-2)}`;
}

export function formatMoney(amount: Money) {
  const [reais, cents] = moneyInputValue(amount).split(',');
  const grouped = reais.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grouped.startsWith('-') ? '-' : ''}R$ ${grouped.replace('-', '')},${cents}`;
}

export function namedRecordOptions<Id extends string>(records: readonly { id: Id; name: string }[], prefix = '') {
  const counts = new Map<string, number>();
  for (const { name } of records) counts.set(name, (counts.get(name) ?? 0) + 1);
  return records.map(({ id, name }) => ({
    value: id,
    label: `${prefix}${name}${(counts.get(name) ?? 0) > 1 ? ` · Registro ${id.split(':')[1]}` : ''}`,
  }));
}
