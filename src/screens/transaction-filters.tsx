import { useState } from 'react';
import { View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/ui';
import { FormOptions, FormTextField } from '@/components/ui/form-fields';
import { DomainError, type TransactionFilters } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectCategories, selectRecords, selectTransactions } from '@/state/financial-selectors';

import { OperationMessage, moduleStyles } from './account-card-ui';
import { parseCivilDate } from './financial-input';
import { transactionTypeOptions } from './transaction-form';

type Criteria = Omit<TransactionFilters, 'from' | 'to'>;

export function TransactionFiltersForm({ apply }: { apply: (filters: TransactionFilters) => void }) {
  const state = useFinancialState();
  const [criteria, setCriteria] = useState<Criteria>({});
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState<DomainError>();
  function update<Key extends keyof Criteria>(key: Key, value: Criteria[Key]) {
    setCriteria((previous) => ({ ...previous, [key]: value }));
  }
  function submit() {
    try {
      const filters = {
        ...criteria,
        from: from.trim() ? parseCivilDate(from, 'from') : undefined,
        to: to.trim() ? parseCivilDate(to, 'to') : undefined,
      };
      selectTransactions(state, filters);
      setError(undefined);
      apply(filters);
    } catch (cause) {
      if (!(cause instanceof DomainError)) throw cause;
      setError(cause);
    }
  }
  function clear() {
    setCriteria({});
    setFrom('');
    setTo('');
    setError(undefined);
    apply({});
  }
  return <View style={moduleStyles.form}>
    <FormTextField label="Data inicial" placeholder="DD/MM/AAAA" value={from} onChangeText={setFrom}
      keyboardType="numbers-and-punctuation" error={error?.field === 'from' ? error.message : undefined} />
    <FormTextField label="Data final" placeholder="DD/MM/AAAA" value={to} onChangeText={setTo}
      keyboardType="numbers-and-punctuation" error={error?.field === 'to' ? error.message : undefined} />
    <FormOptions label="Tipo" value={criteria.type ?? ''} onChange={(value) => update('type', value || undefined)}
      options={[{ value: '', label: 'Todos os tipos' }, ...transactionTypeOptions]} />
    <FormOptions label="Categoria" value={criteria.categoryId ?? ''} onChange={(value) => update('categoryId', value || undefined)}
      options={[{ value: '', label: 'Todas as categorias' }, ...selectCategories().map(({ id, name }) => ({ value: id, label: name }))]} />
    <FormOptions label="Conta efetiva" value={criteria.accountId ?? ''} onChange={(value) => update('accountId', value || undefined)}
      options={[{ value: '', label: 'Todas as contas' }, ...selectRecords(state, 'accounts').map(({ id, name }) => ({ value: id, label: name }))]} />
    <FormOptions label="Cartão" value={criteria.cardId ?? ''} onChange={(value) => update('cardId', value || undefined)}
      options={[{ value: '', label: 'Todos os cartões' }, ...selectRecords(state, 'cards').map(({ id, name }) => ({ value: id, label: name }))]} />
    <OperationMessage message={error?.field === 'from' || error?.field === 'to' ? undefined : error?.message} />
    <PrimaryButton label="Aplicar filtros" onPress={submit} />
    <SecondaryButton label="Limpar filtros" onPress={clear} />
  </View>;
}
