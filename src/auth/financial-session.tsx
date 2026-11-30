import { useRootNavigationState } from 'expo-router';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/ui';
import { getUserFinancialStorage } from '@/persistence/financial-storage';
import { legacyImport } from '@/persistence/legacy-import';
import { AuthFeedback, AuthPage, useAuthAction } from '@/screens/auth-ui';
import { FinancialProvider, useFinancialRestoration } from '@/state/financial-provider';
import { colors } from '@/theme';
import type { LocalProfile } from './local-auth';
import { useSession } from './session';
import { measureAuthStep, reportAuthTiming } from './auth-timing';

export function FinancialSession({ user, children }: PropsWithChildren<{ user: LocalProfile }>) {
  const { logout } = useSession();
  const action = useAuthAction();
  const [status, setStatus] = useState<'loading' | 'ready' | 'available' | 'pending' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    measureAuthStep('financeiro:verificação-importação', () => legacyImport.status(user.id)).then((result) => {
      if (active) setStatus(result === 'unavailable' ? 'ready' : result);
    }).catch(() => {
      if (active) setStatus('failed');
    });
    return () => { active = false; };
  }, [user.id, attempt]);

  if (status === 'ready') return <FinancialProvider storage={getUserFinancialStorage(user.id)}>
    <FinancialStartup />
    {children}
  </FinancialProvider>;

  if (status === 'loading') return <AuthPage title="Abrindo sua conta">
    <ActivityIndicator color={colors.primaryAction} />
  </AuthPage>;

  if (status === 'failed') return <AuthPage title="Não foi possível abrir a conta"
    description="O armazenamento local está indisponível.">
    <PrimaryButton label="Tentar novamente" disabled={action.busy}
      onPress={() => { setStatus('loading'); setAttempt((value) => value + 1); }} />
    <AuthFeedback {...action} />
    <SecondaryButton label="Sair da conta" disabled={action.busy} onPress={() => void action.run(logout)} />
  </AuthPage>;

  return <AuthPage title={status === 'pending' ? 'Concluir importação' : 'Importar registros existentes'}
    description={`Os registros anteriores poderão ser importados uma única vez para ${user.email}.`}>
    <AuthFeedback {...action} />
    <PrimaryButton label={status === 'pending' ? 'Retomar importação' : 'Confirmar importação para esta conta'}
      disabled={action.busy} loading={action.loading} onPress={() => void action.run(async () => {
        try {
          await legacyImport.importTo(user.id);
          setStatus('ready');
        } catch (error) {
          // Após uma gravação parcial, a sessão precisa retomar a mesma importação.
          const latest = await legacyImport.status(user.id).catch(() => 'pending');
          if (latest === 'pending') setStatus('pending');
          throw error;
        }
      })} />
    {status === 'available' && <SecondaryButton label="Continuar sem importar" disabled={action.busy}
      onPress={() => setStatus('ready')} />}
    <SecondaryButton label="Sair da conta" disabled={action.busy} onPress={() => void action.run(logout)} />
  </AuthPage>;
}

function FinancialStartup() {
  const { takeLegacyUpgrade } = useSession();
  const { availability } = useFinancialRestoration();
  const navigation = useRootNavigationState();
  const route = navigation?.routes[navigation.index ?? 0]?.name;
  const hasPrivateRoute = route === '(tabs)' || route === '(complementares)' || route === 'perfil';
  const [started] = useState(() => performance.now());

  useEffect(() => {
    if (hasPrivateRoute) reportAuthTiming?.('navegação:rota-protegida', performance.now() - started);
  }, [hasPrivateRoute, started]);

  useEffect(() => {
    if (!hasPrivateRoute || availability.status !== 'ready') return;
    const upgrade = takeLegacyUpgrade();
    if (!upgrade) return;
    let active = true;
    const task = setTimeout(() => {
      void measureAuthStep('migração:verificador-legado', () => upgrade(() => active)).catch(() => {
        reportAuthTiming?.('migração:falha');
      });
    }, 750);
    return () => { active = false; clearTimeout(task); };
  }, [availability.status, hasPrivateRoute, takeLegacyUpgrade]);

  return null;
}
