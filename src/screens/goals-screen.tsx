import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState, PrimaryButton, SecondaryButton } from '@/components/ui';
import { DomainError, type EntityId } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectGoalProgress, selectRecords } from '@/state/financial-selectors';
import { colors, palette, radii, spacing } from '@/theme';

import { FinancialModule, OperationMessage, RecordTile, useFinancialMutation } from './account-card-ui';
import { dateInputValue, formatMoney } from './financial-input';

const percentFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

function goalIndicators(state: ReturnType<typeof useFinancialState>, id: EntityId<'goal'>) {
  try {
    const { accumulated, utilizationPercent, completed } = selectGoalProgress(state, id);
    const detail = `Acumulado: ${formatMoney(accumulated)} · ${percentFormat.format(utilizationPercent)}%`;
    return { detail: completed ? `${detail}\nMeta atingida` : detail, percent: utilizationPercent };
  } catch (error) {
    if (!(error instanceof DomainError) || error.code !== 'MONEY_OVERFLOW') throw error;
    return { detail: 'Acumulado acima da faixa monetária suportada.' };
  }
}

export function GoalsScreen() {
  return <FinancialModule title="Metas" fallback="/" tab><Goals /></FinancialModule>;
}

function Goals() {
  const state = useFinancialState();
  const router = useRouter();
  const mutation = useFinancialMutation();
  const [confirming, setConfirming] = useState<EntityId<'goal'>>();
  const goals = selectRecords(state, 'goals');

  return <>
    <PrimaryButton label="Nova meta" onPress={() => router.push('/metas/nova')} disabled={mutation.busy} />
    <OperationMessage message={mutation.error?.message} />
    {!goals.length && <EmptyState title="Nenhuma meta cadastrada" description="Crie uma meta para acompanhar suas reservas." />}
    {goals.map(({ id, name, targetAmount, dueDate }) => {
      const indicators = goalIndicators(state, id);
      const detail = [`Valor-alvo: ${formatMoney(targetAmount)}`, indicators.detail,
        ...(dueDate ? [`Prazo: ${dateInputValue(dueDate)}`] : [])].join('\n');
      return <RecordTile key={id} name={name} detail={detail} kind="goal" busy={mutation.busy} confirming={confirming === id}
        confirmation="Excluir definitivamente esta meta e seu histórico de aportes e resgates?"
        edit={() => router.push({ pathname: '/metas/[id]/editar', params: { id } })}
        remove={() => { mutation.clearError(); setConfirming(id); }}
        cancel={() => setConfirming(undefined)}
        confirm={() => {
          void mutation.run(() => ({ type: 'delete', kind: 'goal', id }), () => setConfirming(undefined))
            .finally(() => setConfirming(undefined));
        }}>
        {indicators.percent !== undefined && <View aria-hidden style={styles.track}>
          <View style={[styles.fill, { width: `${Math.min(indicators.percent, 100)}%` }]} />
        </View>}
        <SecondaryButton label="Movimentos" accessibilityLabel={`Movimentos de ${name}`}
          disabled={mutation.busy || confirming === id}
          onPress={() => router.push({ pathname: '/metas/[id]/movimentos', params: { id } })} />
      </RecordTile>;
    })}
  </>;
}

const styles = StyleSheet.create({
  track: { height: spacing.xs, borderRadius: radii.pill, backgroundColor: colors.balanceSurface, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: palette.gold },
});
