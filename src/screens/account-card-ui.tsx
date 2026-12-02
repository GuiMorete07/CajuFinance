import { useRouter } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';

import { ErrorState, PrimaryButton, ScreenContainer, SecondaryButton, SectionHeader } from '@/components/ui';
import { TextAction } from '@/components/ui/buttons';
import { DomainError, type DomainErrorCode } from '@/domain';
import { type FinancialCommand } from '@/state/financial-actions';
import { useFinancialCommands, useFinancialPersistence, useFinancialRestoration } from '@/state/financial-provider';
import { colors, layoutSpacing, radii, spacing, typography } from '@/theme';

export type ModulePath = '/contas' | '/cartoes' | '/transacoes' | '/orcamentos' | '/metas';

export function useModuleBack(fallback: ModulePath | '/') {
  const router = useRouter();
  return () => router.canGoBack() ? router.back() : router.replace(fallback);
}

export function FinancialModule({ title, fallback, form = false, tab = false, children }: {
  title: string;
  fallback: ModulePath | '/';
  form?: boolean;
  tab?: boolean;
  children: ReactNode;
}) {
  const goBack = useModuleBack(fallback);
  return (
    <ScreenContainer
      scroll
      safeAreaEdges={tab ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      contentStyle={styles.content}
      scrollViewProps={{ automaticallyAdjustKeyboardInsets: form && Platform.OS === 'ios' }}>
      {!tab && <TextAction label="Voltar" onPress={goBack} />}
      <SectionHeader title={title} />
      <FinancialContent>{children}</FinancialContent>
    </ScreenContainer>
  );
}

export function FinancialContent({ children }: { children: ReactNode }) {
  const { availability, retry } = useFinancialRestoration();
  if (availability.status === 'restoring') {
    return <View accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primaryAction} />
      <Text style={styles.body}>Carregando dados financeiros…</Text>
    </View>;
  }
  if (availability.status === 'failed') {
    return <ErrorState title="Dados financeiros indisponíveis"
      message="Não foi possível restaurar os registros. Tente novamente."
      action={{ label: 'Tentar restaurar novamente', onPress: () => retry() }} />;
  }
  return <><PersistenceFeedback />{children}</>;
}

function PersistenceFeedback() {
  const { persistence, retry } = useFinancialPersistence();
  if (persistence.status === 'failed') {
    return <ErrorState title="Falha na gravação"
      message="As alterações estão em memória. Tente gravá-las novamente."
      action={{ label: 'Tentar gravar novamente', onPress: () => retry() }} />;
  }
  if (persistence.status === 'pending') {
    return <Text accessibilityLiveRegion="polite" style={styles.body}>Gravação pendente…</Text>;
  }
  if (persistence.status === 'synced' && persistence.hasSnapshot) {
    return <Text accessibilityLiveRegion="polite" style={styles.body}>Gravação confirmada.</Text>;
  }
  return null;
}

export function MissingRecord({ label, path }: { label: string; path: ModulePath }) {
  const router = useRouter();
  return <ErrorState title={label} message="O registro pode ter sido removido ou o endereço é inválido."
    action={{ label: 'Voltar à listagem', onPress: () => router.replace(path) }} />;
}

type OperationError = { code?: DomainErrorCode; field?: string; message: string };

export function useFinancialMutation(closeOnSuccess = false) {
  const execute = useFinancialCommands();
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<OperationError>();
  async function run(command: () => FinancialCommand, onApplied: () => void) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(undefined);
    let closing = false;
    try {
      const result = await execute(command());
      switch (result.status) {
        case 'applied':
          closing = closeOnSuccess;
          onApplied();
          break;
        case 'rejected':
          setError(result.error);
          break;
        case 'unavailable':
          setError({ message: result.reason === 'closing-session'
            ? 'A sessão está sendo encerrada.'
            : 'Os dados financeiros estão indisponíveis. Aguarde a restauração e tente novamente.' });
          break;
        case 'failed':
          setError({ message: 'Não foi possível aplicar a operação. Tente novamente.' });
          break;
      }
    } catch (cause) {
      closing = false;
      setError(cause instanceof DomainError ? cause : { message: 'Ocorreu uma falha inesperada. Tente novamente.' });
    } finally {
      if (!closing) {
        locked.current = false;
        setBusy(false);
      }
    }
  }
  return { run, busy, error, clearError: () => setError(undefined) };
}

export function OperationMessage({ message }: { message?: string }) {
  return message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null;
}

export function RecordTile({ name, detail, kind, edit, remove, confirming, confirm, cancel, busy, message, confirmation, children }: {
  name: string;
  detail: string;
  kind: 'account' | 'card' | 'income' | 'expense' | 'budget' | 'over-budget' | 'goal';
  edit: () => void;
  remove: () => void;
  confirming: boolean;
  confirm: () => void;
  cancel: () => void;
  busy: boolean;
  message?: string;
  confirmation?: string;
  children?: ReactNode;
}) {
  return (
    <View style={[styles.tile, tileStyles[kind]]}>
      <Text accessibilityRole="header" style={styles.tileName}>{name}</Text>
      <Text style={styles.tileDetail}>{detail}</Text>
      {children}
      <View style={styles.actions}>
        <SecondaryButton label="Editar" accessibilityLabel={`Editar ${name}`} onPress={edit} disabled={busy || confirming} />
        <SecondaryButton label="Excluir" accessibilityLabel={`Excluir ${name}`} onPress={remove} disabled={busy || confirming} />
      </View>
      {confirming && (
        <View style={styles.actions}>
          <Text style={styles.tileDetail}>{confirmation ?? `Excluir “${name}” definitivamente?`}</Text>
          <SecondaryButton label="Cancelar exclusão" onPress={cancel} disabled={busy} />
          <PrimaryButton label="Confirmar exclusão" accessibilityHint={`Excluir ${name}`} onPress={confirm} loading={busy} />
        </View>
      )}
      {message && <Text accessibilityRole="alert" style={styles.tileDetail}>{message}</Text>}
    </View>
  );
}

export const moduleStyles = StyleSheet.create({
  form: { gap: spacing.md },
});

const styles = StyleSheet.create({
  content: { gap: layoutSpacing.sectionGap, paddingVertical: spacing.lg },
  body: { ...typography.body, color: colors.text },
  error: { ...typography.body, color: colors.danger },
  tile: { borderRadius: radii.card, padding: layoutSpacing.cardPadding, gap: spacing.sm },
  account: { backgroundColor: colors.primaryAction },
  card: { backgroundColor: colors.accentAction },
  overBudget: { backgroundColor: colors.danger },
  tileName: { ...typography.sectionTitle, color: colors.onPrimary },
  tileDetail: { ...typography.body, color: colors.onPrimary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'center' },
});

const tileStyles = {
  account: styles.account,
  card: styles.card,
  income: styles.account,
  expense: styles.card,
  budget: styles.account,
  goal: styles.account,
  'over-budget': styles.overBudget,
};
