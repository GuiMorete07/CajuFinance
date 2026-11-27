import { invalidData } from '../errors/domain-error';

export function readRecord(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    invalidData(field, 'Informe um objeto válido.');
  }
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== Object.prototype) {
    invalidData(field, 'Informe um objeto simples.');
  }

  const record: Record<string, unknown> = Object.setPrototypeOf({}, null);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, 'value')) {
      invalidData(field, 'Informe um objeto com propriedades de dados.');
    }
    if (typeof key === 'string') record[key] = descriptor.value;
  }
  return record;
}

export function readName(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    invalidData('name', 'Informe um nome.');
  }
  return value.trim();
}

export function readOneOf<const T extends string>(
  value: unknown,
  options: readonly T[],
  field: string,
): T {
  const option = options.find((candidate) => candidate === value);
  if (option === undefined) invalidData(field, 'Selecione uma opção válida.');
  return option;
}
