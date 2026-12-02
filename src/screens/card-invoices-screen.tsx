import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState, PrimaryButton, SecondaryButton, SectionHeader } from '@/components/ui';
import { civilDate, creditInvoices, creditSummary, DomainError, entityId, type LocalDate, type Money } from '@/domain';
import { useFinancialClock, useFinancialState } from '@/state/financial-provider';
import { selectCardAccount, selectCategoryById, selectRecordById } from '@/state/financial-selectors';
import { borders, colors, layoutSpacing, radii, spacing, typography } from '@/theme';

import { FinancialModule, MissingRecord, OperationMessage, useFinancialMutation } from './account-card-ui';
import { dateInputValue, formatMoney } from './financial-input';

const statusLabels = { open: 'Aberta', closed: 'Fechada', overdue: 'Vencida', paid: 'Paga' };

function isPayable(status: keyof typeof statusLabels) {
  return status === 'closed' || status === 'overdue';
}

export function CardInvoicesScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <FinancialModule title="Faturas" fallback="/cartoes"><Invoices key={id} id={id} /></FinancialModule>;
}

function Invoices({ id }: { id?: string }) {
  const state = useFinancialState();
  const now = useFinancialClock();
  const mutation = useFinancialMutation();
  const [confirmation, setConfirmation] = useState<{ closingDate: LocalDate; amount: Money }>();
  const [paid, setPaid] = useState(false);
  let card;
  try {
    card = selectRecordById(state, 'cards', entityId(id, 'card'));
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
  }
  if (card?.type !== 'credit') return <MissingRecord label="Cartão de crédito não encontrado" path="/cartoes" />;

  const cardId = card.id;
  const account = selectCardAccount(state, cardId);
  const summary = creditSummary(card, state.collections);
  const invoices = creditInvoices(card, state.collections, civilDate(now()));
  const activeConfirmation = invoices.some(({ closingDate, status }) =>
    closingDate === confirmation?.closingDate && isPayable(status)) ? confirmation : undefined;
  return <>
    <SectionHeader title={card.name} description={`Conta vinculada: ${account.name}`} />
    <View style={styles.card}>
      <Text style={styles.detail}>Limite total: {formatMoney(card.creditLimit)}</Text>
      <Text style={styles.detail}>Limite utilizado: {formatMoney(summary.used)}</Text>
      <Text style={styles.detail}>Limite disponível: {formatMoney(summary.available)}</Text>
      <Text style={styles.detail}>Fechamento dia {card.closingDay} · Vencimento dia {card.dueDay}</Text>
    </View>
    {paid && <Text accessibilityLiveRegion="polite" style={styles.detail}>Pagamento simulado registrado.</Text>}
    <OperationMessage message={mutation.error?.message} />
    {!invoices.length && <EmptyState title="Nenhuma fatura" description="As compras no crédito aparecerão aqui." />}
    {invoices.map((invoice) => {
      const closingDate = invoice.closingDate;
      const confirming = activeConfirmation?.closingDate === closingDate;

      return <View key={closingDate} style={styles.card}>
        <SectionHeader title={`Fatura de ${dateInputValue(closingDate)}`} description={statusLabels[invoice.status]} />
        <Text style={styles.amount}>{formatMoney(invoice.amount)}</Text>
        <Text style={styles.detail}>Vencimento: {dateInputValue(invoice.dueDate)}</Text>
        {invoice.payment && <Text style={styles.detail}>Pagamento simulado em {dateInputValue(invoice.payment.date)}</Text>}
        {invoice.purchases.map(({ id, date, amount, categoryId, description }) => (
          <Text key={id} style={styles.detail}>
            {dateInputValue(date)} · {description || selectCategoryById(categoryId)?.name} · {formatMoney(amount)}
          </Text>
        ))}
        {isPayable(invoice.status) && (confirming ? <>
          <Text style={styles.detail}>Debitar {formatMoney(activeConfirmation.amount)} da conta {account.name}?</Text>
          <PrimaryButton label="Confirmar pagamento simulado" loading={mutation.busy}
            onPress={() => void mutation.run(
              () => ({ type: 'pay-invoice', cardId, closingDate, expectedAmount: activeConfirmation.amount }),
              () => { setConfirmation(undefined); setPaid(true); },
            ).finally(() => setConfirmation(undefined))} />
          <SecondaryButton label="Cancelar pagamento" disabled={mutation.busy} onPress={() => setConfirmation(undefined)} />
        </> : <SecondaryButton label="Simular pagamento integral" disabled={mutation.busy || !!activeConfirmation}
          accessibilityLabel={`Simular pagamento da fatura de ${dateInputValue(closingDate)}`}
          onPress={() => {
            mutation.clearError();
            setPaid(false);
            setConfirmation({ closingDate, amount: invoice.amount });
          }} />)}
      </View>;
    })}
  </>;
}

const styles = StyleSheet.create({
  card: { ...borders.decorative, padding: layoutSpacing.cardPadding, borderRadius: radii.card,
    gap: spacing.sm, backgroundColor: colors.surface },
  amount: { ...typography.cardValue, color: colors.primaryAction },
  detail: { ...typography.body, color: colors.text },
});
