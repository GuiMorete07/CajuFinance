import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EmptyState, FormDateField, PrimaryButton, SecondaryButton } from '@/components/ui';
import { FormOptions, FormTextField } from '@/components/ui/form-fields';
import { civilDate, DomainError, entityId, parseMoneyPtBr, type CategoryId, type FinancialSource,
  type TransactionData, type TransactionType } from '@/domain';
import { useFinancialClock, useFinancialState } from '@/state/financial-provider';
import { selectCategories, selectRecordById, selectRecords } from '@/state/financial-selectors';

import { FinancialModule, MissingRecord, OperationMessage, moduleStyles,
  useFinancialMutation, useModuleBack } from './account-card-ui';
import { dateInputValue, moneyInputValue, namedRecordOptions, parseCivilDate } from './financial-input';

export const transactionTypeOptions = [
  { value: 'income', label: 'Receita' },
  { value: 'expense', label: 'Despesa' },
] as const;

export function TransactionFormScreen({ editing = false }: { editing?: boolean }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <FinancialModule title={editing ? 'Editar transação' : 'Nova transação'} fallback="/transacoes" form>
    <TransactionFormContent editing={editing} id={id} />
  </FinancialModule>;
}

function TransactionFormContent({ editing, id }: { editing: boolean; id?: string }) {
  const state = useFinancialState();
  const router = useRouter();
  let record: TransactionData | undefined;
  if (editing) {
    try {
      record = selectRecordById(state, 'transactions', entityId(id, 'transaction'));
    } catch (error) {
      if (!(error instanceof DomainError)) throw error;
    }
    if (!record) return <MissingRecord label="Transação não encontrada" path="/transacoes" />;
  }
  if (!selectRecords(state, 'accounts').length) {
    return <EmptyState title="Nenhuma conta disponível" description="Cadastre uma conta para registrar uma transação."
      action={{ label: 'Cadastrar conta', onPress: () => router.push('/contas/nova') }} />;
  }
  return <TransactionForm key={record?.id ?? 'new'} record={record} />;
}

function TransactionForm({ record }: { record?: TransactionData }) {
  const state = useFinancialState();
  const now = useFinancialClock();
  const goBack = useModuleBack('/transacoes');
  const mutation = useFinancialMutation(true);
  const [type, setType] = useState<TransactionType>(record?.type ?? 'expense');
  const [amount, setAmount] = useState(record ? moneyInputValue(record.amount) : '');
  const [date, setDate] = useState(record ? dateInputValue(record.date) : '');
  const [categoryId, setCategoryId] = useState<CategoryId | undefined>(record?.categoryId);
  const [source, setSource] = useState<FinancialSource | undefined>(record?.source);
  const [description, setDescription] = useState(record?.description ?? '');
  const effectiveAccountId = source?.kind === 'card'
    ? selectRecordById(state, 'cards', source.id)?.accountId
    : source?.id;
  const minimumDate = effectiveAccountId && selectRecordById(state, 'accounts', effectiveAccountId)?.openingDate;
  const cards = selectRecords(state, 'cards');
  const sources = [
    ...namedRecordOptions(selectRecords(state, 'accounts'), 'Conta: '),
    ...(type === 'expense' ? namedRecordOptions(cards, 'Cartão: ').map((option) => ({
      ...option, label: cards.find(({ id }) => id === option.value)?.type === 'credit'
        ? `${option.label} · Crédito` : option.label,
    })) : []),
  ];
  const categoryOptions = selectCategories().filter((category) => category.type === type)
    .map(({ id, name }) => ({ value: id, label: name }));

  function changeType(next: TransactionType) {
    if (next === type) return;
    setType(next);
    setCategoryId(undefined);
    if (next === 'income' && source?.kind === 'card') setSource(undefined);
    mutation.clearError();
  }

  function submit() {
    void mutation.run(() => {
      const parsedAmount = parseMoneyPtBr(amount);
      const parsedDate = parseCivilDate(date, 'date');
      if (!categoryId) throw new DomainError('INVALID_DATA', 'categoryId', 'Selecione uma categoria.');
      if (!source) throw new DomainError('INVALID_DATA', 'source', 'Selecione uma origem.');
      const input = { type, amount: parsedAmount, date: parsedDate, categoryId, source, description };
      return record
        ? { type: 'update', kind: 'transaction', id: record.id, input }
        : { type: 'create', kind: 'transaction', input };
    }, goBack);
  }

  const fieldError = (...fields: string[]) =>
    fields.some((field) => field === mutation.error?.field) ? mutation.error?.message : undefined;
  const sourceError = fieldError('source', 'source.id', 'source.kind', 'accountId', 'cardId');
  const inlineError = sourceError || fieldError('type', 'amount', 'date', 'categoryId', 'description');
  return <View style={moduleStyles.form}>
    <FormOptions label="Tipo" value={type} options={transactionTypeOptions} onChange={changeType}
      disabled={mutation.busy} error={fieldError('type')} />
    <FormTextField label="Valor" value={amount} onChangeText={setAmount} placeholder="Ex.: 25,50"
      keyboardType="numbers-and-punctuation" disabled={mutation.busy} error={fieldError('amount')} />
    <FormDateField label="Data" value={date} onChangeText={setDate} minimumDate={minimumDate}
      latestDate={() => civilDate(now())} disabled={mutation.busy} error={fieldError('date')} />
    <FormOptions label="Categoria" value={categoryId} options={categoryOptions} onChange={setCategoryId}
      disabled={mutation.busy} error={fieldError('categoryId')} />
    <FormOptions label="Origem" value={source?.id} options={sources} onChange={(id) => {
      setSource(id.startsWith('account:') ? { kind: 'account', id: entityId(id, 'account') } : { kind: 'card', id: entityId(id, 'card') });
    }} disabled={mutation.busy} error={sourceError} />
    <FormTextField label="Descrição (opcional)" value={description} onChangeText={setDescription}
      disabled={mutation.busy} error={fieldError('description')} />
    <OperationMessage message={inlineError ? undefined : mutation.error?.message} />
    <PrimaryButton label="Salvar" onPress={submit} loading={mutation.busy} />
    <SecondaryButton label="Cancelar" onPress={goBack} disabled={mutation.busy} />
  </View>;
}
