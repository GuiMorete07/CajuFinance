import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState, PrimaryButton, SecondaryButton, SectionHeader } from '@/components/ui';
import { FormOptions, FormTextField } from '@/components/ui/form-fields';
import { DomainError, parseMoneyPtBr, type Account, type EntityId, type Goal, type GoalMovementKind } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectGoalMovements, selectRecordById, selectRecords } from '@/state/financial-selectors';
import { colors, layoutSpacing, radii, spacing, typography } from '@/theme';

import { FinancialModule, OperationMessage, moduleStyles, useFinancialMutation } from './account-card-ui';
import { dateInputValue, formatMoney } from './financial-input';
import { GoalRouteRecord } from './goal-form';

const movementLabels = { contribution: 'Contribuição', withdrawal: 'Retirada' } as const;

export function GoalMovementsScreen() {
  return <FinancialModule title="Movimentos da meta" fallback="/metas" form>
    <GoalRouteRecord>{(goal) => <GoalMovements key={goal.id} goal={goal} />}</GoalRouteRecord>
  </FinancialModule>;
}

function GoalMovements({ goal }: { goal: Goal }) {
  const router = useRouter();
  const state = useFinancialState();
  const [kind, setKind] = useState<GoalMovementKind>();
  const accounts = selectRecords(state, 'accounts');
  const movements = selectGoalMovements(state, goal.id);

  return <>
    <SectionHeader title={goal.name} />
    {!accounts.length ? <EmptyState title="Nenhuma conta disponível" description="Cadastre uma conta para movimentar a reserva."
      action={{ label: 'Cadastrar conta', onPress: () => router.push('/contas/nova') }} />
      : kind ? <MovementForm goalId={goal.id} kind={kind} accounts={accounts} close={() => setKind(undefined)} />
        : <View style={moduleStyles.form}>
          <PrimaryButton label="Contribuir" onPress={() => setKind('contribution')} />
          <SecondaryButton label="Retirar" onPress={() => setKind('withdrawal')} />
        </View>}
    <SectionHeader title="Histórico" />
    {!movements.length && <EmptyState title="Nenhum movimento registrado" description="As contribuições e retiradas aparecerão aqui." />}
    {movements.map(({ id, accountId, kind, date, amount }) => (
      <View key={id} style={styles.movement}>
        <Text style={styles.title}>{movementLabels[kind]} · {formatMoney(amount)}</Text>
        <Text style={styles.detail}>{dateInputValue(date)} · {selectRecordById(state, 'accounts', accountId)?.name}</Text>
      </View>
    ))}
  </>;
}

function MovementForm({ goalId, kind, accounts, close }: {
  goalId: EntityId<'goal'>; kind: GoalMovementKind; accounts: readonly Account[]; close: () => void;
}) {
  const mutation = useFinancialMutation(true);
  const [accountId, setAccountId] = useState<EntityId<'account'>>();
  const [amount, setAmount] = useState('');
  const accountError = ['accountId', 'date'].includes(mutation.error?.field ?? '') ? mutation.error?.message : undefined;
  const amountError = mutation.error?.field === 'amount' ? mutation.error.message : undefined;

  function submit() {
    void mutation.run(() => {
      if (!accountId) throw new DomainError('INVALID_DATA', 'accountId', 'Selecione uma conta.');
      return { type: 'record-movement', input: { goalId, accountId, kind, amount: parseMoneyPtBr(amount) } };
    }, close);
  }

  return <View style={moduleStyles.form}>
    <SectionHeader title={movementLabels[kind]} />
    <FormOptions label="Conta" value={accountId} onChange={setAccountId}
      options={accounts.map(({ id, name, openingDate }) => ({
        value: id,
        label: accounts.some((other) => other.id !== id && other.name === name)
          ? `${name} · ${dateInputValue(openingDate)} · ${id.split(':')[1]}` : name,
      }))} disabled={mutation.busy} error={accountError} />
    <FormTextField label="Valor" placeholder="Ex.: 25,00" value={amount} onChangeText={setAmount}
      keyboardType="numbers-and-punctuation" disabled={mutation.busy} error={amountError} />
    <OperationMessage message={accountError || amountError ? undefined : mutation.error?.message} />
    <PrimaryButton label="Registrar movimento" onPress={submit} loading={mutation.busy} />
    <SecondaryButton label="Cancelar" onPress={close} disabled={mutation.busy} />
  </View>;
}

const styles = StyleSheet.create({
  movement: { backgroundColor: colors.surface, borderRadius: radii.card, padding: layoutSpacing.cardPadding, gap: spacing.xs },
  title: { ...typography.button, color: colors.text },
  detail: { ...typography.body, color: colors.textMuted },
});
