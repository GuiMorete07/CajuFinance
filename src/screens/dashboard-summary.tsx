import { StyleSheet, Text, View } from 'react-native';

import { EmptyState, SectionHeader } from '@/components/ui';
import { creditSummary, DomainError, sumMoneyExact, type Money } from '@/domain';
import { useFinancialState } from '@/state/financial-provider';
import {
  selectBudgetUsage, selectCategoryById, selectConsolidatedAvailableBalance, selectConsolidatedReserve,
  selectGoalProgress, selectNetWorth, selectRecords, selectTransactionTotal, selectTransactions,
} from '@/state/financial-selectors';
import type { FinancialState } from '@/state/financial-state';
import { borders, colors, layoutSpacing, radii, shadows, spacing, typography } from '@/theme';

import { formatBudgetPeriod } from './budget-period';
import { dateInputValue, formatMoney } from './financial-input';

const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const recentLimit = 5;

function indicator<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch (error) {
    if (!(error instanceof DomainError) || error.code !== 'MONEY_OVERFLOW') throw error;
    return undefined;
  }
}

export function DashboardSummary() {
  const state = useFinancialState();
  return <>
    <BalanceCard state={state} />
    {!selectRecords(state, 'accounts').length && <EmptyState title="Nenhuma conta cadastrada"
      description="Cadastre uma conta para acompanhar seu patrimônio e saldo disponível." />}
    <BudgetSummary state={state} />
    <GoalSummary state={state} />
    <RecentTransactions state={state} />
  </>;
}

function BalanceCard({ state }: { state: FinancialState }) {
  const creditCards = state.collections.cards.filter((card) => card.type === 'credit');
  return <View style={styles.balanceCard}>
    <BalanceMetric label="Patrimônio líquido" value={indicator(() => selectNetWorth(state))} featured />
    <View style={styles.metrics}>
      <BalanceMetric label="Receitas · total" value={indicator(() => selectTransactionTotal(state, 'income'))}
        tint={colors.incomeOnDark} />
      <BalanceMetric label="Despesas · total" value={indicator(() => selectTransactionTotal(state, 'expense'))}
        tint={colors.expenseOnDark} />
      <BalanceMetric label="Saldo disponível" value={indicator(() => selectConsolidatedAvailableBalance(state))} />
      <BalanceMetric label="Reservas" value={indicator(() => selectConsolidatedReserve(state))} />
      {creditCards.length > 0 && <BalanceMetric label="Faturas em aberto"
        value={indicator(() => sumMoneyExact(creditCards.map((card) => creditSummary(card, state.collections).used)))} />}
    </View>
  </View>;
}

function BalanceMetric({ label, value, featured = false, tint = colors.onPrimary }: {
  label: string; value?: Money; featured?: boolean; tint?: string;
}) {
  return <View style={featured ? undefined : styles.metric}>
    <Text style={styles.balanceLabel}>{label}</Text>
    <Text style={[value === undefined ? typography.body : featured ? typography.balance : typography.button, { color: tint }]}>
      {value === undefined ? 'Valor fora da faixa monetária' : formatMoney(value)}
    </Text>
  </View>;
}

function BudgetSummary({ state }: { state: FinancialState }) {
  const budgets = selectRecords(state, 'budgets');
  return <View style={styles.section}>
    <SectionHeader title="Resumo de orçamentos" />
    {!budgets.length && <EmptyState title="Nenhum orçamento cadastrado" description="Os limites mensais aparecerão aqui." />}
    {budgets.map(({ id, categoryId, period, limit }) => {
      const usage = indicator(() => selectBudgetUsage(state, id));
      return <View key={id} style={styles.row}>
        <Text style={styles.title}>{selectCategoryById(categoryId)?.name} · {formatBudgetPeriod(period)}</Text>
        {usage ? <Text style={styles.detail}>
          {formatMoney(usage.consumed)} de {formatMoney(limit)} · {percent.format(usage.utilizationPercent)}%
        </Text> : <Text style={styles.detail}>Consumo fora da faixa monetária.</Text>}
        {usage !== undefined && usage.exceeded > 0 && (
          <Text style={styles.exceeded}>Limite ultrapassado em {formatMoney(usage.exceeded)}.</Text>
        )}
      </View>;
    })}
  </View>;
}

function GoalSummary({ state }: { state: FinancialState }) {
  const goals = selectRecords(state, 'goals');
  return <View style={styles.section}>
    <SectionHeader title="Resumo de metas" />
    {!goals.length && <EmptyState title="Nenhuma meta cadastrada" description="O progresso das metas aparecerá aqui." />}
    {goals.map(({ id, name, targetAmount }) => {
      const progress = indicator(() => selectGoalProgress(state, id));
      return <View key={id} style={styles.row}>
        <Text style={styles.title}>{name}</Text>
        {progress ? <Text style={styles.detail}>
          {formatMoney(progress.accumulated)} de {formatMoney(targetAmount)} · {percent.format(progress.utilizationPercent)}%
        </Text> : <Text style={styles.detail}>Acumulado fora da faixa monetária.</Text>}
        {progress?.completed && <Text style={styles.detail}>Meta atingida</Text>}
      </View>;
    })}
  </View>;
}

function RecentTransactions({ state }: { state: FinancialState }) {
  const recent = [...selectTransactions(state)].reverse()
    .sort((first, second) => second.date.localeCompare(first.date)).slice(0, recentLimit);

  return <View style={styles.section}>
    <SectionHeader title="Transações recentes" />
    {!recent.length && <EmptyState title="Nenhuma transação registrada" description="As últimas movimentações aparecerão aqui." />}
    {recent.map(({ id, amount, categoryId, date, description, type }) => {
      const category = selectCategoryById(categoryId)?.name;
      const income = type === 'income';
      return <View key={id} style={styles.row}>
        <Text style={styles.title}>{description || category}</Text>
        <Text style={styles.detail}>{dateInputValue(date)}{description && category ? ` · ${category}` : ''}</Text>
        <Text style={[styles.title, income ? styles.income : styles.expense]}>
          {income ? 'Receita' : 'Despesa'} · {formatMoney(amount)}
        </Text>
      </View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  balanceCard: {
    ...shadows.surface, backgroundColor: colors.balanceSurface,
    borderRadius: radii.featuredCard, padding: layoutSpacing.roomyCardPadding, gap: spacing.md,
  },
  balanceLabel: { ...typography.label, color: colors.onPrimary },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metric: { flexGrow: 1, flexBasis: 115, gap: spacing.xxs },
  section: { gap: spacing.sm },
  row: {
    ...borders.decorative, backgroundColor: colors.surface, padding: layoutSpacing.cardPadding,
    borderRadius: radii.card, gap: spacing.xxs,
  },
  title: { ...typography.button, color: colors.text },
  detail: { ...typography.body, color: colors.textMuted },
  income: { color: colors.success },
  expense: { color: colors.danger },
  exceeded: { ...typography.label, color: colors.danger },
});
