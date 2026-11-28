import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EmptyState, PrimaryButton, SecondaryButton } from '@/components/ui';
import { type EntityId, type TransactionFilters } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectCategoryById, selectRecordById, selectTransactionAccount, selectTransactions } from '@/state/financial-selectors';

import { FinancialModule, OperationMessage, RecordTile, useFinancialMutation } from './account-card-ui';
import { dateInputValue, formatMoney } from './financial-input';
import { TransactionFiltersForm } from './transaction-filters';

export function TransactionsScreen() {
  return <FinancialModule title="Transações" fallback="/" tab><Transactions /></FinancialModule>;
}

function Transactions() {
  const state = useFinancialState();
  const router = useRouter();
  const mutation = useFinancialMutation();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<TransactionFilters>({});
  const [confirming, setConfirming] = useState<EntityId<'transaction'>>();
  const transactions = selectTransactions(state, filters);
  const filtered = Object.values(filters).some((value) => value !== undefined);
  return <>
    <PrimaryButton label="Nova transação" onPress={() => router.push('/transacoes/nova')} disabled={mutation.busy} />
    <SecondaryButton label={filtersOpen ? 'Ocultar filtros' : filtered ? 'Filtros ativos' : 'Filtros'}
      onPress={() => setFiltersOpen(!filtersOpen)} />
    <TransactionFilterPanel visible={filtersOpen} apply={setFilters} />
    <OperationMessage message={mutation.error?.message} />
    {!transactions.length && <EmptyState title={filtered ? 'Nenhuma transação encontrada' : 'Nenhuma transação registrada'}
      description={filtered ? 'Ajuste os filtros para ver outros registros.' : 'Os lançamentos cadastrados aparecerão aqui.'} />}
    {transactions.map((transaction) => {
      const { id, type, amount, date, categoryId, source, description } = transaction;
      const account = selectTransactionAccount(state, id);
      const card = source.kind === 'card' ? selectRecordById(state, 'cards', source.id) : undefined;
      const category = selectCategoryById(categoryId)?.name ?? 'Categoria';
      const detail = [
        `${type === 'income' ? 'Receita' : 'Despesa'} · ${formatMoney(amount)}`,
        `${dateInputValue(date)} · ${category}`,
        card ? `Cartão: ${card.name} · Conta: ${account.name}` : `Conta: ${account.name}`,
      ].join('\n');
      return <RecordTile key={id} name={description || category} detail={detail}
        kind={type} busy={mutation.busy} confirming={id === confirming}
        edit={() => router.push({ pathname: '/transacoes/[id]/editar', params: { id } })}
        remove={() => { mutation.clearError(); setConfirming(id); }}
        cancel={() => setConfirming(undefined)}
        confirm={() => {
          void mutation.run(() => ({ type: 'delete', kind: 'transaction', id }), () => setConfirming(undefined))
            .finally(() => setConfirming(undefined));
        }} />;
    })}
  </>;
}

function TransactionFilterPanel({ visible, apply }: {
  visible: boolean;
  apply: (filters: TransactionFilters) => void;
}) {
  return <View style={!visible ? { display: 'none' } : undefined}><TransactionFiltersForm apply={apply} /></View>;
}
