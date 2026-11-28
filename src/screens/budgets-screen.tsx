import { useRouter } from 'expo-router';
import { useState } from 'react';

import { EmptyState, PrimaryButton } from '@/components/ui';
import { DomainError, type EntityId } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectBudgetUsage, selectCategoryById, selectRecords } from '@/state/financial-selectors';

import { FinancialModule, OperationMessage, RecordTile, useFinancialMutation } from './account-card-ui';
import { formatBudgetPeriod } from './budget-period';
import { formatMoney } from './financial-input';

const percentFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

function budgetUsage(state: ReturnType<typeof useFinancialState>, id: EntityId<'budget'>) {
  try {
    const { consumed, remaining, exceeded, utilizationPercent } = selectBudgetUsage(state, id);
    const lines = [
      `Consumido: ${formatMoney(consumed)}`,
      `Restante: ${formatMoney(remaining)}`,
      `Utilizado: ${percentFormat.format(utilizationPercent)}%`,
    ];
    if (exceeded > 0) lines.push(`Limite ultrapassado em ${formatMoney(exceeded)}.`);
    return { lines, exceeded: exceeded > 0 };
  } catch (error) {
    if (!(error instanceof DomainError) || error.code !== 'MONEY_OVERFLOW') throw error;
    return { lines: ['Consumo acima da faixa monetária suportada.'], exceeded: true };
  }
}

export function BudgetsScreen() {
  return <FinancialModule title="Orçamentos" fallback="/"><Budgets /></FinancialModule>;
}

function Budgets() {
  const state = useFinancialState();
  const router = useRouter();
  const mutation = useFinancialMutation();
  const [confirming, setConfirming] = useState<EntityId<'budget'>>();
  const budgets = selectRecords(state, 'budgets');

  return <>
    <PrimaryButton label="Novo orçamento" onPress={() => router.push('/orcamentos/novo')} disabled={mutation.busy} />
    <OperationMessage message={mutation.error?.message} />
    {!budgets.length && <EmptyState title="Nenhum orçamento cadastrado"
      description="Crie um limite mensal para acompanhar as despesas de uma categoria." />}
    {budgets.map(({ id, categoryId, period, limit }) => {
      const usage = budgetUsage(state, id);
      const name = `${selectCategoryById(categoryId)?.name ?? 'Categoria'} · ${formatBudgetPeriod(period)}`;
      const detail = [`Limite: ${formatMoney(limit)}`, ...usage.lines].join('\n');
      return <RecordTile key={id} name={name} detail={detail} kind={usage.exceeded ? 'over-budget' : 'budget'}
        busy={mutation.busy} confirming={confirming === id}
        edit={() => router.push({ pathname: '/orcamentos/[id]/editar', params: { id } })}
        remove={() => { mutation.clearError(); setConfirming(id); }}
        cancel={() => setConfirming(undefined)}
        confirm={() => {
          void mutation.run(() => ({ type: 'delete', kind: 'budget', id }), () => setConfirming(undefined))
            .finally(() => setConfirming(undefined));
        }} />;
    })}
  </>;
}
