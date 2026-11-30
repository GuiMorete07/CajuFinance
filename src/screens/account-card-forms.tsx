import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/ui';
import { FormOptions, FormTextField } from '@/components/ui/form-fields';
import { FormDateField } from '@/components/ui/form-date-field';
import {
  DomainError, accountTypeLabels, billingDay, entityId, parseMoneyPtBr,
  type Account, type AccountType, type Card, type EntityKind, type Money,
} from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import { selectRecordById, selectRecords } from '@/state/financial-selectors';

import { CardNeedsAccount } from './account-card-lists';
import { dateInputValue, moneyInputValue, parseCivilDate } from './financial-input';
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

function parseBillingDay(value: string, field: string) {
  return billingDay(/^\d{1,2}$/.test(value.trim()) ? Number(value) : undefined, field);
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
      const input = { name, openingBalance: parseMoneyPtBr(balance), openingDate: parseCivilDate(date, 'openingDate'), type: type || undefined };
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
      <FormDateField label="Data-base" value={date} onChangeText={setDate} disabled={form.busy} error={fields[2]} />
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
  const [type, setType] = useState<'debit' | 'credit'>(card?.type ?? 'debit');
  const [limit, setLimit] = useState(card?.type === 'credit' ? moneyInputValue(card.creditLimit) : '');
  const [closing, setClosing] = useState(card?.type === 'credit' ? String(card.closingDay) : '');
  const [due, setDue] = useState(card?.type === 'credit' ? String(card.dueDay) : '');
  const form = useRecordForm('/cartoes');
  function submit() {
    void form.run(() => {
      if (!name.trim()) throw new DomainError('INVALID_DATA', 'name', 'Informe um nome.');
      if (!accountId) throw new DomainError('INVALID_DATA', 'accountId', 'Selecione a conta vinculada.');
      let creditLimit: Money | undefined;
      if (type === 'credit') {
        try {
          creditLimit = parseMoneyPtBr(limit);
        } catch (error) {
          if (!(error instanceof DomainError)) throw error;
          throw new DomainError(error.code, 'creditLimit', error.message);
        }
      }
      const input = creditLimit === undefined ? { name, accountId, type: 'debit' as const }
        : { name, accountId, type: 'credit' as const, creditLimit,
          closingDay: parseBillingDay(closing, 'closingDay'), dueDay: parseBillingDay(due, 'dueDay') };
      return card ? { type: 'update', kind: 'card', id: card.id, input } : { type: 'create', kind: 'card', input };
    }, form.goBack);
  }
  const nameError = form.fieldError('name');
  const accountError = form.fieldError('accountId');
  const typeError = form.fieldError('type');
  const limitError = form.fieldError('creditLimit') || form.fieldError('amount');
  const closingError = form.fieldError('closingDay');
  const dueError = form.fieldError('dueDay');
  return (
    <View style={moduleStyles.form}>
      <FormTextField label="Nome" value={name} onChangeText={setName} disabled={form.busy} error={nameError} />
      <FormOptions label="Tipo de cartão" value={type}
        options={[{ value: 'debit', label: 'Débito' }, { value: 'credit', label: 'Crédito' }]}
        onChange={setType} disabled={form.busy} error={typeError} />
      {type === 'credit' && <>
        <FormTextField label="Limite total" value={limit} onChangeText={setLimit}
          inputMode="decimal" placeholder="Ex.: 1000,00" disabled={form.busy} error={limitError} />
        <FormTextField label="Dia de fechamento" value={closing} onChangeText={setClosing}
          inputMode="numeric" maxLength={2} disabled={form.busy} error={closingError} />
        <FormTextField label="Dia de vencimento" value={due} onChangeText={setDue}
          inputMode="numeric" maxLength={2} disabled={form.busy} error={dueError} />
      </>}
      <FormOptions label="Conta vinculada" value={accountId}
        options={accounts.map(({ id, name, openingDate }) => ({
          value: id,
          label: accounts.some((other) => other.id !== id && other.name === name) ? `${name} · ${dateInputValue(openingDate)} · ${id.split(':')[1]}` : name,
        }))}
        onChange={setAccountId} disabled={form.busy} error={accountError} />
      <FormActions busy={form.busy} submit={submit} cancel={form.goBack}
        message={nameError || accountError || typeError || closingError || dueError || (type === 'credit' && limitError)
          ? undefined : form.error?.message} />
    </View>
  );
}
