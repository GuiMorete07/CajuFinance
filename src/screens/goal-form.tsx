import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/ui';
import { FormTextField } from '@/components/ui/form-fields';
import { FormDateField } from '@/components/ui/form-date-field';
import { DomainError, entityId, parseMoneyPtBr, type Goal } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectRecordById } from '@/state/financial-selectors';

import { FinancialModule, MissingRecord, OperationMessage, moduleStyles,
  useFinancialMutation, useModuleBack } from './account-card-ui';
import { dateInputValue, moneyInputValue, parseCivilDate } from './financial-input';

export function GoalFormScreen({ editing = false }: { editing?: boolean }) {
  return <FinancialModule title={editing ? 'Editar meta' : 'Nova meta'} fallback="/metas" form>
    {editing ? <GoalRouteRecord>{(goal) => <GoalForm key={goal.id} goal={goal} />}</GoalRouteRecord> : <GoalForm />}
  </FinancialModule>;
}

export function GoalRouteRecord({ children }: { children: (goal: Goal) => React.ReactNode }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const state = useFinancialState();
  let goal: Goal | undefined;
  try {
    goal = selectRecordById(state, 'goals', entityId(id, 'goal'));
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
  }
  return goal ? children(goal) : <MissingRecord label="Meta não encontrada" path="/metas" />;
}

function GoalForm({ goal }: { goal?: Goal }) {
  const goBack = useModuleBack('/metas');
  const mutation = useFinancialMutation(true);
  const [name, setName] = useState(goal?.name ?? '');
  const [target, setTarget] = useState(goal ? moneyInputValue(goal.targetAmount) : '');
  const [dueDate, setDueDate] = useState(goal?.dueDate ? dateInputValue(goal.dueDate) : '');

  function submit() {
    void mutation.run(() => {
      const input = {
        name,
        targetAmount: parseMoneyPtBr(target),
        dueDate: dueDate.trim() ? parseCivilDate(dueDate, 'dueDate') : undefined,
      };
      return goal
        ? { type: 'update', kind: 'goal', id: goal.id, input }
        : { type: 'create', kind: 'goal', input };
    }, goBack);
  }

  const fieldError = (...fields: string[]) =>
    fields.some((field) => field === mutation.error?.field) ? mutation.error?.message : undefined;
  const nameError = fieldError('name');
  const targetError = fieldError('amount', 'targetAmount');
  const dueDateError = fieldError('dueDate');

  return <View style={moduleStyles.form}>
    <FormTextField label="Nome" value={name} onChangeText={setName} disabled={mutation.busy} error={nameError} />
    <FormTextField label="Valor-alvo" placeholder="Ex.: 500,00" value={target} onChangeText={setTarget}
      keyboardType="numbers-and-punctuation" disabled={mutation.busy} error={targetError} />
    <FormDateField label="Prazo (opcional)" value={dueDate} onChangeText={setDueDate}
      disabled={mutation.busy} error={dueDateError} />
    <OperationMessage message={nameError || targetError || dueDateError ? undefined : mutation.error?.message} />
    <PrimaryButton label="Salvar" onPress={submit} loading={mutation.busy} />
    <SecondaryButton label="Cancelar" onPress={goBack} disabled={mutation.busy} />
  </View>;
}
