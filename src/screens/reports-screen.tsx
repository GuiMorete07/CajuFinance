import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts';

import { EmptyState, ErrorState, PrimaryButton, SecondaryButton, SectionHeader } from '@/components/ui';
import { FormTextField } from '@/components/ui/form-fields';
import { DomainError } from '@/domain';
import { selectFinancialReport, type ReportPeriod } from '@/state/financial-report';
import { useFinancialState } from '@/state/financial-provider';
import { selectTransactions } from '@/state/financial-selectors';
import { borders, colors, layoutSpacing, palette, radii, spacing, typography } from '@/theme';

import { FinancialModule, moduleStyles } from './account-card-ui';
import { dateInputValue, formatMoney, parseCivilDate } from './financial-input';

const categoryColors = [
  palette.primary, palette.orangeAccessible, palette.gold, palette.leaf, palette.primaryDeep,
  palette.danger, palette.textMuted, palette.brandOrange, palette.controlBorder,
];

type Report = ReturnType<typeof selectFinancialReport>;

export function ReportsScreen() {
  return <FinancialModule title="Relatórios" fallback="/" tab><Reports /></FinancialModule>;
}

function Reports() {
  const [period, setPeriod] = useState<ReportPeriod>({});
  return <>
    <PeriodForm apply={setPeriod} />
    <ReportResults period={period} />
  </>;
}

function PeriodForm({ apply }: { apply: (period: ReportPeriod) => void }) {
  const state = useFinancialState();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState<DomainError>();

  function submit() {
    try {
      const period = {
        from: from.trim() ? parseCivilDate(from, 'from') : undefined,
        to: to.trim() ? parseCivilDate(to, 'to') : undefined,
      };
      selectTransactions(state, period);
      setError(undefined);
      apply(period);
    } catch (cause) {
      if (!(cause instanceof DomainError)) throw cause;
      setError(cause);
    }
  }

  function clear() {
    setFrom('');
    setTo('');
    setError(undefined);
    apply({});
  }

  return <View style={styles.card}>
    <SectionHeader title="Período" description="Preencha uma ou ambas as datas para limitar os resultados." />
    <FormTextField label="Data inicial" placeholder="DD/MM/AAAA" value={from} onChangeText={setFrom}
      keyboardType="numbers-and-punctuation" error={error?.field === 'from' ? error.message : undefined} />
    <FormTextField label="Data final" placeholder="DD/MM/AAAA" value={to} onChangeText={setTo}
      keyboardType="numbers-and-punctuation" error={error?.field === 'to' ? error.message : undefined} />
    <PrimaryButton label="Aplicar período" onPress={submit} />
    <SecondaryButton label="Limpar período" onPress={clear} />
  </View>;
}

function ReportResults({ period }: { period: ReportPeriod }) {
  const state = useFinancialState();
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(120, width - 2 * (layoutSpacing.screenHorizontal + layoutSpacing.cardPadding) - spacing.lg);
  const { from, to } = period;
  const periodLabel = from && to ? `${dateInputValue(from)} a ${dateInputValue(to)}`
    : from ? `A partir de ${dateInputValue(from)}` : to ? `Até ${dateInputValue(to)}` : 'Todos os registros';

  let report: Report;
  try {
    report = selectFinancialReport(state, period);
  } catch (error) {
    if (!(error instanceof DomainError) || error.code !== 'MONEY_OVERFLOW') throw error;
    return <ErrorState title="Não foi possível calcular o relatório"
      message="Um total ultrapassa a faixa monetária suportada. Selecione um período menor." />;
  }

  return <>
    <SectionHeader title="Resultados" description={periodLabel} />
    {!report.months.length ? <EmptyState title="Nenhuma transação neste período"
      description="Registre uma movimentação ou altere o período para ver os gráficos." /> : <>
      <Comparison report={report} width={chartWidth} />
      <ExpenseCategories report={report} width={chartWidth} />
      <Evolution report={report} width={chartWidth} />
    </>}
  </>;
}

function Comparison({ report, width }: { report: Report; width: number }) {
  const { income, expenses } = report;
  const data = [
    { value: income / 100, label: 'Receitas', frontColor: colors.success },
    { value: expenses / 100, label: 'Despesas', frontColor: colors.accentAction },
  ];
  return <View style={styles.card}>
    <SectionHeader title="Receitas e despesas" />
    <View aria-hidden>
      <BarChart data={data} width={width} height={120} adjustToWidth hideYAxisText disablePress
        maxValue={Math.max(income, expenses) / 100} noOfSections={3} yAxisThickness={0}
        xAxisColor={colors.controlBorder} xAxisLabelTextStyle={styles.detail} />
    </View>
    <Legend label="Receitas" value={formatMoney(income)} color={colors.success} />
    <Legend label="Despesas" value={formatMoney(expenses)} color={colors.accentAction} />
  </View>;
}

function ExpenseCategories({ report, width }: { report: Report; width: number }) {
  const categories = report.categories.map((category, index) => ({
    ...category, value: category.amount, color: categoryColors[index % categoryColors.length],
  }));

  return <View style={styles.card}>
    <SectionHeader title="Despesas por categoria" />
    {categories.length ? <>
      <View aria-hidden style={styles.pie}>
        <PieChart data={categories} donut radius={Math.min(82, width / 2)} />
      </View>
      {categories.map(({ id, label, amount, color }) => (
        <Legend key={id} label={label} value={formatMoney(amount)} color={color} />
      ))}
    </> : <Text style={styles.detail}>Nenhuma despesa neste período.</Text>}
  </View>;
}

function Evolution({ report, width }: { report: Report; width: number }) {
  const data = report.months.map(({ month, result }) => ({ value: result / 100, label: monthLabel(month) }));
  const max = data.reduce((largest, point) => Math.max(largest, Math.abs(point.value)), 0) || 1;
  const hasNegative = data.some(({ value }) => value < 0);
  const spacingBetweenMonths = 76;

  return <View style={styles.card}>
    <SectionHeader title="Evolução financeira" description="Resultado mensal das movimentações: receitas menos despesas. O gráfico mostra os meses com lançamentos." />
    <View aria-hidden>
      <LineChart data={data} width={width} height={hasNegative ? 72 : 115}
        maxValue={max} mostNegativeValue={hasNegative ? -max : 0} noOfSections={2}
        noOfSectionsBelowXAxis={hasNegative ? 2 : 0} hideYAxisText yAxisThickness={0}
        xAxisColor={colors.controlBorder} color={palette.primary} dataPointsColor={palette.orangeAccessible}
        thickness={2} initialSpacing={spacing.xl} endSpacing={spacing.xxl} spacing={spacingBetweenMonths}
        xAxisLabelTextStyle={styles.detail} />
    </View>
    {report.months.map(({ month, result }) => (
      <Legend key={month} label={monthLabel(month)} value={formatMoney(result)} color={palette.primary} />
    ))}
  </View>;
}

function monthLabel(month: string) {
  return `${month.slice(5)}/${month.slice(0, 4)}`;
}

function Legend({ label, value, color }: { label: string; value: string; color: string }) {
  return <View style={styles.legend}>
    <View aria-hidden style={[styles.swatch, { backgroundColor: color }]} />
    <Text style={styles.legendLabel}>{label}</Text>
    <Text style={styles.value}>{value}</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: {
    ...borders.decorative, ...moduleStyles.form, backgroundColor: colors.surface,
    borderRadius: radii.card, padding: layoutSpacing.cardPadding,
  },
  pie: { alignItems: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  swatch: { width: spacing.sm, height: spacing.sm, borderRadius: radii.pill },
  legendLabel: { ...typography.body, color: colors.text, flexGrow: 1, flexShrink: 1 },
  detail: { ...typography.label, color: colors.textMuted },
  value: { ...typography.button, color: colors.text },
});
