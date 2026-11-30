import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { EmptyState, PrimaryButton, SecondaryButton } from '@/components/ui';
import { creditSummary, DomainError, type EntityId } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectAccountBalance, selectCardAccount, selectRecords } from '@/state/financial-selectors';
import { colors, typography } from '@/theme';

import { FinancialModule, OperationMessage, RecordTile, useFinancialMutation } from './account-card-ui';
import { formatMoney } from './financial-input';

function accountDetail(state: ReturnType<typeof useFinancialState>, id: EntityId<'account'>) {
  try {
    return `Saldo: ${formatMoney(selectAccountBalance(state, id))}`;
  } catch (error) {
    if (!(error instanceof DomainError) || error.code !== 'MONEY_OVERFLOW') throw error;
    return 'Saldo acima do limite de exibição.';
  }
}

export function AccountsScreen() {
  return <FinancialModule title="Contas" fallback="/"><Records kind="account" /></FinancialModule>;
}

export function CardsScreen() {
  return <FinancialModule title="Cartões" fallback="/"><Records kind="card" /></FinancialModule>;
}

export function CardNeedsAccount() {
  const router = useRouter();
  return <EmptyState title="Nenhuma conta disponível" description="Cadastre uma conta para vincular um cartão."
    action={{ label: 'Cadastrar conta', onPress: () => router.push('/contas/nova') }} />;
}

type Selection = { kind: 'account'; id: EntityId<'account'> } | { kind: 'card'; id: EntityId<'card'> };

function Records({ kind }: { kind: Selection['kind'] }) {
  const state = useFinancialState();
  const router = useRouter();
  const mutation = useFinancialMutation();
  const [selection, setSelection] = useState<Selection>();
  const [failureId, setFailureId] = useState<Selection['id']>();
  const accounts = selectRecords(state, 'accounts');
  if (kind === 'card' && accounts.length === 0) return <CardNeedsAccount />;

  const records = kind === 'account'
    ? accounts.map(({ id, name }) => ({ kind, id, name, detail: accountDetail(state, id) }))
    : selectRecords(state, 'cards').map((card) => ({ kind, id: card.id, name: card.name,
      detail: `Conta vinculada: ${selectCardAccount(state, card.id).name}`, card }));

  return (
    <>
      <PrimaryButton label={kind === 'account' ? 'Nova conta' : 'Novo cartão'} disabled={mutation.busy}
        onPress={() => router.push(kind === 'account' ? '/contas/nova' : '/cartoes/novo')} />
      {records.length === 0 && (
        <EmptyState title={kind === 'account' ? 'Nenhuma conta cadastrada' : 'Nenhum cartão cadastrado'}
          description="Os registros cadastrados aparecerão aqui." />
      )}
      {records.map((record) => {
        const card = 'card' in record ? record.card : undefined;
        const limits = card?.type === 'credit' ? creditSummary(card, state.collections) : undefined;
        return <RecordTile key={record.id} {...record} busy={mutation.busy} confirming={selection?.id === record.id}
          message={failureId === record.id ? mutation.error?.message : undefined}
          edit={() => record.kind === 'account'
            ? router.push({ pathname: '/contas/[id]/editar', params: { id: record.id } })
            : router.push({ pathname: '/cartoes/[id]/editar', params: { id: record.id } })}
          remove={() => { mutation.clearError(); setSelection(record); }}
          cancel={() => setSelection(undefined)}
          confirm={() => {
            setFailureId(record.id);
            void mutation.run(() => record.kind === 'account'
              ? { type: 'delete', kind: 'account', id: record.id }
              : { type: 'delete', kind: 'card', id: record.id }, () => setSelection(undefined))
              .finally(() => setSelection(undefined));
          }}
        >
          {card && (card.type === 'credit' && limits ? <>
            <Text style={[typography.label, { color: colors.text }]}>
              {[
                'Crédito',
                `Limite total: ${formatMoney(card.creditLimit)}`,
                `Utilizado: ${formatMoney(limits.used)}`,
                `Disponível: ${formatMoney(limits.available)}`,
              ].join('\n')}
            </Text>
            <SecondaryButton label="Ver faturas" accessibilityLabel={`Ver faturas de ${record.name}`}
              disabled={mutation.busy || selection?.id === record.id}
              onPress={() => router.push({ pathname: '/cartoes/[id]/faturas', params: { id: card.id } })} />
          </> : <Text style={[typography.label, { color: colors.text }]}>Débito</Text>)}
        </RecordTile>;
      })}
      {failureId && !records.some(({ id }) => id === failureId) && <OperationMessage message={mutation.error?.message} />}
    </>
  );
}
