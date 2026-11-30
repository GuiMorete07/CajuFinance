import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts';

import { EmptyState, ErrorState, FormDateField, PrimaryButton, SecondaryButton, SectionHeader } from '@/components/ui';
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
    <FormDateField label="Data inicial" value={from} onChangeText={setFrom}
      error={error?.field === 'from' ? error.message : undefined} />
    <FormDateField label="Data final" value={to} onChangeText={setTo}
      error={error?.field === 'to' ? error.message : undefined} />
    <PrimaryButton label="Aplicar período" onPress={submit} />
    <SecondaryButton label="Limpar período" onPress={clear} />
  </View>;
}

function ReportResults({ period }: { period: ReportPeriod }) {
  const state = useFinancialState();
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
      <Comparison report={report} />
      <ExpenseCategories report={report} />
      <Evolution report={report} />
    </>}
  </>;
}

function ChartPlot({ testID, children }: { testID: string; children: (width: number) => ReactNode }) {
  const [width, setWidth] = useState(0);
  return <View aria-hidden testID={testID} style={styles.plot}
    onLayout={({ nativeEvent }) => setWidth(Math.floor(nativeEvent.layout.width))}>
    {width > 0 && children(width)}
  </View>;
}

function Comparison({ report }: { report: Report }) {
  const { income, expenses } = report;
  const data = [
    { value: income / 100, frontColor: colors.success },
    { value: expenses / 100, frontColor: colors.accentAction },
  ];
  return <View style={styles.card}>
    <SectionHeader title="Receitas e despesas" />
    <ChartPlot testID="report-comparison-plot">{(width) => (
      <BarChart data={data} width={width} height={120} disableScroll hideYAxisText disablePress
        barWidth={width / 4} spacing={width / 4} initialSpacing={width / 8} endSpacing={width / 8}
        maxValue={Math.max(income, expenses) / 100 * 1.1} noOfSections={3} yAxisThickness={0} yAxisLabelWidth={0}
        xAxisColor={colors.controlBorder} />
    )}</ChartPlot>
    <Legend label="Receitas" value={formatMoney(income)} color={colors.success} />
    <Legend label="Despesas" value={formatMoney(expenses)} color={colors.accentAction} />
  </View>;
}

function ExpenseCategories({ report }: { report: Report }) {
  const categories = report.categories.map((category, index) => ({
    ...category, value: category.amount, color: categoryColors[index % categoryColors.length],
  }));

  return <View style={styles.card}>
    <SectionHeader title="Despesas por categoria" />
    {categories.length ? <>
      <ChartPlot testID="report-categories-plot">{(width) => (
        <View style={styles.pie}>
          <PieChart data={categories} donut radius={Math.min(82, width / 2)}
            innerCircleColor={colors.surface} paddingHorizontal={0} paddingVertical={0} />
        </View>
      )}</ChartPlot>
      {categories.map(({ id, label, amount, color }) => (
        <Legend key={id} label={label} value={formatMoney(amount)} color={color} />
      ))}
    </> : <Text style={styles.detail}>Nenhuma despesa neste período.</Text>}
  </View>;
}

function Evolution({ report }: { report: Report }) {
  const data = report.months.map(({ month, result }) => ({ value: result / 100, label: monthLabel(month) }));
  const max = data.reduce((largest, point) => Math.max(largest, Math.abs(point.value)), 0) * 1.1 || 1;
  const hasNegative = data.some(({ value }) => value < 0);
  const minimumMonthSpacing = 76;
  const pointRadius = 4;

  return <View style={styles.card}>
    <SectionHeader title="Evolução financeira" description="Resultado mensal das movimentações: receitas menos despesas. O gráfico mostra os meses com lançamentos." />
    <ChartPlot testID="report-evolution-plot">{(width) => {
      if (width <= pointRadius) return null;
      const plotWidth = width - pointRadius;
      const scrolls = data.length * minimumMonthSpacing > plotWidth;
      const monthSpacing = Math.max(minimumMonthSpacing, plotWidth / data.length);
      const inset = Math.min(plotWidth, monthSpacing) / 2;
      return <LineChart data={data} width={plotWidth} height={hasNegative ? 72 : 115}
        maxValue={max} mostNegativeValue={hasNegative ? -max : 0} noOfSections={2}
        noOfSectionsBelowXAxis={hasNegative ? 2 : 0} hideYAxisText yAxisThickness={0} yAxisLabelWidth={0}
        xAxisColor={colors.controlBorder} color={palette.primary} dataPointsColor={palette.orangeAccessible}
        dataPointsRadius={pointRadius} thickness={2} initialSpacing={inset} endSpacing={inset}
        spacing={monthSpacing} disableScroll={!scrolls} showScrollIndicator={scrolls}
        nestedScrollEnabled xAxisLabelsHeight={24} xAxisLabelTextStyle={styles.detail} />;
    }}</ChartPlot>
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
  plot: { alignSelf: 'stretch' },
  pie: { alignItems: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  swatch: { width: spacing.sm, height: spacing.sm, borderRadius: radii.pill },
  legendLabel: { ...typography.body, color: colors.text, flexGrow: 1, flexShrink: 1 },
  detail: { ...typography.label, color: colors.textMuted },
  value: { ...typography.button, color: colors.text },
});
