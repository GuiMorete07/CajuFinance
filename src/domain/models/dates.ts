import { invalidData } from '../errors/domain-error';

declare const localDateBrand: unique symbol;
declare const yearMonthBrand: unique symbol;
declare const utcTimestampBrand: unique symbol;

export type LocalDate = string & { readonly [localDateBrand]: true };
export type YearMonth = string & { readonly [yearMonthBrand]: true };
export type UtcTimestamp = string & { readonly [utcTimestampBrand]: true };

function isYearMonth(value: unknown): value is YearMonth {
  return typeof value === 'string' && value.length === 7 && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== 'string' || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (!isYearMonth(value.slice(0, 7))) return false;

  const [year, month, day] = value.split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= daysInMonth[month - 1];
}

export function localDate(value: unknown, field = 'date'): LocalDate {
  if (!isLocalDate(value)) invalidData(field, 'Informe uma data civil válida no formato AAAA-MM-DD.');
  return value;
}

export function civilDate(instant: Date): LocalDate {
  const year = String(instant.getFullYear()).padStart(4, '0');
  const month = String(instant.getMonth() + 1).padStart(2, '0');
  const day = String(instant.getDate()).padStart(2, '0');
  return localDate(`${year}-${month}-${day}`);
}

export function yearMonth(value: unknown, field = 'period'): YearMonth {
  if (!isYearMonth(value)) invalidData(field, 'Informe um mês válido no formato AAAA-MM.');
  return value;
}

function isCanonicalUtc(value: string): value is UtcTimestamp {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  if (!isLocalDate(value.slice(0, 10))) return false;
  const instant = new Date(value);
  return Number.isFinite(instant.getTime()) && instant.toISOString() === value;
}

export function utcTimestamp(value: unknown, field: string): UtcTimestamp {
  if (typeof value !== 'string') invalidData(field, 'Informe um instante válido em UTC.');
  const canonical = value.replace(
    /(T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/,
    (_match, time: string, decimals: string = '') => `${time}.${decimals.padEnd(3, '0')}Z`,
  );
  if (!isCanonicalUtc(canonical)) invalidData(field, 'Informe um instante válido em UTC.');
  return canonical;
}
