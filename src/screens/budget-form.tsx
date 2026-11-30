import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/ui';
import { FormOptions, FormTextField } from '@/components/ui/form-fields';
import { FormMonthField } from '@/components/ui/form-month-field';
import { DomainError, entityId, parseMoneyPtBr, type Budget, type CategoryId } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectCategories, selectRecordById } from '@/state/financial-selectors';

import { FinancialModule, MissingRecord, OperationMessage, moduleStyles,
  useFinancialMutation, useModuleBack } from './account-card-ui';
import { formatBudgetPeriod, parseBudgetPeriod } from './budget-period';
import { moneyInputValue } from './financial-input';

export function BudgetFormScreen({ editing = false }: { editing?: boolean }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <FinancialModule title={editing ? 'Editar orçamento' : 'Novo orçamento'} fallback="/orcamentos" form>
    <BudgetFormContent editing={editing} id={id} />
  </FinancialModule>;
}

function BudgetFormContent({ editing, id }: { editing: boolean; id?: string }) {
  const state = useFinancialState();
  let budget: Budget | undefined;
  if (editing) {
    try {
      budget = selectRecordById(state, 'budgets', entityId(id, 'budget'));
    } catch (error) {
      if (!(error instanceof DomainError)) throw error;
    }
    if (!budget) return <MissingRecord label="Orçamento não encontrado" path="/orcamentos" />;
  }
  return <BudgetForm key={budget?.id ?? 'new'} budget={budget} />;
}

const expenseOptions = selectCategories().filter(({ type }) => type === 'expense')
  .map(({ id, name }) => ({ value: id, label: name }));

function BudgetForm({ budget }: { budget?: Budget }) {
  const goBack = useModuleBack('/orcamentos');
  const mutation = useFinancialMutation(true);
  const [categoryId, setCategoryId] = useState<CategoryId | undefined>(budget?.categoryId);
  const [period, setPeriod] = useState(budget ? formatBudgetPeriod(budget.period) : '');
  const [limit, setLimit] = useState(budget ? moneyInputValue(budget.limit) : '');

  function submit() {
    void mutation.run(() => {
      if (!categoryId) throw new DomainError('INVALID_DATA', 'categoryId', 'Selecione uma categoria de despesa.');
      const input = { categoryId, period: parseBudgetPeriod(period), limit: parseMoneyPtBr(limit) };
      return budget
        ? { type: 'update', kind: 'budget', id: budget.id, input }
        : { type: 'create', kind: 'budget', input };
    }, goBack);
  }

  const fieldError = (...fields: string[]) =>
    fields.some((field) => field === mutation.error?.field) ? mutation.error?.message : undefined;
  const categoryError = fieldError('categoryId');
  const periodError = fieldError('period');
  const limitError = fieldError('amount', 'limit');

  return <View style={moduleStyles.form}>
    <FormOptions label="Categoria de despesa" options={expenseOptions} value={categoryId}
      onChange={setCategoryId} disabled={mutation.busy} error={categoryError} />
    <FormMonthField label="Mês de referência" value={period} onChangeText={setPeriod}
      disabled={mutation.busy} error={periodError} />
    <FormTextField label="Limite mensal" placeholder="Ex.: 300,00" value={limit} onChangeText={setLimit}
      keyboardType="numbers-and-punctuation" disabled={mutation.busy} error={limitError} />
    <OperationMessage message={categoryError || periodError || limitError ? undefined : mutation.error?.message} />
    <PrimaryButton label="Salvar" onPress={submit} loading={mutation.busy} />
    <SecondaryButton label="Cancelar" onPress={goBack} disabled={mutation.busy} />
  </View>;
}
