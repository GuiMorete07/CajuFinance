import { useRouter } from 'expo-router';
import { ChartNoAxesCombined, CreditCard, Landmark, List, Target, Wallet } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState, ErrorState, ScreenContainer } from '@/components/ui';
import { TextAction } from '@/components/ui/buttons';
import { colors, layoutSpacing, minimumTouchTarget, radii, spacing, typography } from '@/theme';

type ModuleScreenProps = {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  Icon: ComponentType<{ color: string; size: number }>;
  complementary?: boolean;
};

function ModuleScreen({
  title,
  description,
  emptyTitle,
  emptyDescription,
  Icon,
  complementary = false,
}: ModuleScreenProps) {
  const router = useRouter();

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  return (
    <ScreenContainer
      scroll
      safeAreaEdges={complementary ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      contentStyle={styles.content}>
      <View style={styles.heading}>
        {complementary && <TextAction label="Voltar" onPress={goBack} />}
        <Text accessibilityRole="header" style={[typography.screenTitle, styles.title]}>{title}</Text>
        <Text style={[typography.body, styles.description]}>{description}</Text>
      </View>
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        visual={
          <View style={styles.icon}>
            <Icon color={colors.primaryAction} size={24} />
          </View>
        }
      />
    </ScreenContainer>
  );
}

export function TransactionsScreen() {
  return (
    <ModuleScreen
      title="Transações"
      description="Acompanhe suas receitas e despesas."
      emptyTitle="Nenhuma transação registrada"
      emptyDescription="As movimentações registradas aparecerão aqui."
      Icon={List}
    />
  );
}

export function GoalsScreen() {
  return (
    <ModuleScreen
      title="Metas"
      description="Organize seus objetivos de economia."
      emptyTitle="Nenhuma meta cadastrada"
      emptyDescription="Suas metas e seu progresso aparecerão aqui."
      Icon={Target}
    />
  );
}

export function ReportsScreen() {
  return (
    <ModuleScreen
      title="Relatórios"
      description="Consulte a distribuição de gastos e a evolução financeira."
      emptyTitle="Nenhum relatório disponível"
      emptyDescription="Os relatórios serão exibidos quando houver movimentações para analisar."
      Icon={ChartNoAxesCombined}
    />
  );
}

export function AccountsScreen() {
  return (
    <ModuleScreen
      title="Contas"
      description="Consulte suas contas cadastradas manualmente."
      emptyTitle="Nenhuma conta cadastrada"
      emptyDescription="Suas contas aparecerão aqui."
      Icon={Landmark}
      complementary
    />
  );
}

export function CardsScreen() {
  return (
    <ModuleScreen
      title="Cartões"
      description="Consulte seus cartões e as contas vinculadas."
      emptyTitle="Nenhum cartão cadastrado"
      emptyDescription="Seus cartões aparecerão aqui."
      Icon={CreditCard}
      complementary
    />
  );
}

export function BudgetsScreen() {
  return (
    <ModuleScreen
      title="Orçamentos"
      description="Acompanhe seus limites mensais por categoria."
      emptyTitle="Nenhum orçamento cadastrado"
      emptyDescription="Seus orçamentos aparecerão aqui."
      Icon={Wallet}
      complementary
    />
  );
}

export function NotFoundScreen() {
  const router = useRouter();
  return (
    <ScreenContainer scroll safeAreaEdges={['top', 'left', 'right', 'bottom']} contentStyle={styles.content}>
      <ErrorState
        title="Página não encontrada"
        message="Confira o endereço ou volte ao Início para continuar."
        action={{ label: 'Ir para o Início', onPress: () => router.replace('/') }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: spacing.lg, gap: layoutSpacing.sectionGap },
  heading: { gap: spacing.xs },
  title: { color: colors.text },
  description: { color: colors.textMuted },
  icon: {
    width: minimumTouchTarget,
    height: minimumTouchTarget,
    borderRadius: radii.field,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
