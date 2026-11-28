import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/ui';
import { FormOptions, FormTextField } from '@/components/ui/form-fields';
import {
  DomainError, accountTypeLabels, entityId, localDate, parseMoneyPtBr,
  type Account, type AccountType, type Card, type EntityKind,
} from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectRecordById, selectRecords } from '@/state/financial-selectors';

import { CardNeedsAccount, moneyInputValue } from './account-card-lists';
import { FinancialModule, MissingRecord, OperationMessage, moduleStyles,
  useFinancialMutation, useModuleBack, type ModulePath } from './account-card-ui';

function readRouteId<Kind extends EntityKind>(value: string | string[] | undefined, kind: Kind) {
  try {
    return entityId(value, kind);
  } catch (error) {
    if (error instanceof DomainError) return undefined;
    throw error;
  }
}

export function AccountFormScreen({ editing = false }: { editing?: boolean }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <FinancialModule title={editing ? 'Editar conta' : 'Nova conta'} fallback="/contas" form>
    <AccountFormContent editing={editing} id={id} />
  </FinancialModule>;
}

function AccountFormContent({ editing, id }: { editing: boolean; id?: string }) {
  const state = useFinancialState();
  const recordId = editing ? readRouteId(id, 'account') : undefined;
  const account = recordId && selectRecordById(state, 'accounts', recordId);
  if (editing && !account) return <MissingRecord label="Conta não encontrada" path="/contas" />;
  return <AccountForm key={account?.id ?? 'new'} account={account} />;
}

export function CardFormScreen({ editing = false }: { editing?: boolean }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <FinancialModule title={editing ? 'Editar cartão' : 'Novo cartão'} fallback="/cartoes" form>
    <CardFormContent editing={editing} id={id} />
  </FinancialModule>;
}

function CardFormContent({ editing, id }: { editing: boolean; id?: string }) {
  const state = useFinancialState();
  const recordId = editing ? readRouteId(id, 'card') : undefined;
  const card = recordId && selectRecordById(state, 'cards', recordId);
  const accounts = selectRecords(state, 'accounts');
  if (editing && !card) return <MissingRecord label="Cartão não encontrado" path="/cartoes" />;
  if (!accounts.length) return <CardNeedsAccount />;
  return <CardForm key={card?.id ?? 'new'} card={card} accounts={accounts} />;
}

const accountOptions = [
  { value: '', label: 'Sem tipo' },
  ...Object.entries(accountTypeLabels).map(([value, label]) => ({ value: value as AccountType, label })),
] as const;

function dateInputValue(date: string) {
  return date.split('-').reverse().join('/');
}

function parseDate(value: string) {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!parts) throw new DomainError('INVALID_DATA', 'openingDate', 'Informe a data no formato DD/MM/AAAA.');
  const [, day, month, year] = parts;
  return localDate(`${year}-${month}-${day}`, 'openingDate');
}

function useRecordForm(path: ModulePath) {
  const goBack = useModuleBack(path);
  const mutation = useFinancialMutation(true);
  function fieldError(field: string) {
    return mutation.error?.field === field ? mutation.error.message : undefined;
  }
  return { ...mutation, goBack, fieldError };
}

function FormActions({ busy, submit, cancel, message }: {
  busy: boolean; submit: () => void; cancel: () => void; message?: string;
}) {
  return <>
    <OperationMessage message={message} />
    <PrimaryButton label="Salvar" loading={busy} onPress={submit} />
    <SecondaryButton label="Cancelar" disabled={busy} onPress={cancel} />
  </>;
}

function AccountForm({ account }: { account?: Account }) {
  const [name, setName] = useState(account?.name ?? '');
  const [balance, setBalance] = useState(account ? moneyInputValue(account.openingBalance) : '');
  const [date, setDate] = useState(account ? dateInputValue(account.openingDate) : '');
  const [type, setType] = useState<AccountType | ''>(account?.type ?? '');
  const form = useRecordForm('/contas');
  function submit() {
    void form.run(() => {
      if (!name.trim()) throw new DomainError('INVALID_DATA', 'name', 'Informe um nome.');
      const input = { name, openingBalance: parseMoneyPtBr(balance), openingDate: parseDate(date), type: type || undefined };
      return account
        ? { type: 'update', kind: 'account', id: account.id, input }
        : { type: 'create', kind: 'account', input };
    }, form.goBack);
  }
  const balanceError = form.error?.code === 'INVALID_DATA' ? form.fieldError('amount') : form.fieldError('openingBalance');
  const fields = [form.fieldError('name'), balanceError, form.fieldError('openingDate'), form.fieldError('type')];
  return (
    <View style={moduleStyles.form}>
      <FormTextField label="Nome" value={name} onChangeText={setName} disabled={form.busy} error={fields[0]} />
      <FormTextField label="Saldo inicial" placeholder="Ex.: -10,50" value={balance} onChangeText={setBalance}
        keyboardType="numbers-and-punctuation" disabled={form.busy} error={fields[1]} />
      <FormTextField label="Data-base" placeholder="DD/MM/AAAA" value={date} onChangeText={setDate}
        keyboardType="numbers-and-punctuation" disabled={form.busy} error={fields[2]} />
      <FormOptions label="Tipo de conta (opcional)" value={type} options={accountOptions} onChange={setType}
        disabled={form.busy} error={fields[3]} />
      <FormActions busy={form.busy} submit={submit} cancel={form.goBack}
        message={fields.some(Boolean) ? undefined : form.error?.message} />
    </View>
  );
}

function CardForm({ card, accounts }: { card?: Card; accounts: readonly Account[] }) {
  const [name, setName] = useState(card?.name ?? '');
  const [accountId, setAccountId] = useState(card?.accountId);
  const form = useRecordForm('/cartoes');
  function submit() {
    void form.run(() => {
      if (!name.trim()) throw new DomainError('INVALID_DATA', 'name', 'Informe um nome.');
      if (!accountId) throw new DomainError('INVALID_DATA', 'accountId', 'Selecione a conta vinculada.');
      const input = { name, accountId };
      return card ? { type: 'update', kind: 'card', id: card.id, input } : { type: 'create', kind: 'card', input };
    }, form.goBack);
  }
  const nameError = form.fieldError('name');
  const accountError = form.fieldError('accountId');
  return (
    <View style={moduleStyles.form}>
      <FormTextField label="Nome" value={name} onChangeText={setName} disabled={form.busy} error={nameError} />
      <FormOptions label="Conta vinculada" value={accountId}
        options={accounts.map(({ id, name, openingDate }) => ({
          value: id,
          label: accounts.some((other) => other.id !== id && other.name === name) ? `${name} · ${dateInputValue(openingDate)} · ${id.split(':')[1]}` : name,
        }))}
        onChange={setAccountId} disabled={form.busy} error={accountError} />
      <FormActions busy={form.busy} submit={submit} cancel={form.goBack}
        message={nameError || accountError ? undefined : form.error?.message} />
    </View>
  );
}
