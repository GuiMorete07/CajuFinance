import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, Keyboard, Platform, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer, SecondaryButton, SectionHeader } from '@/components/ui';
import { FormTextField } from '@/components/ui/form-fields';
import { AuthError } from '@/auth/local-auth';
import { borders, colors, layoutSpacing, radii, spacing, typography } from '@/theme';

export function AuthPage({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <ScreenContainer scroll safeAreaEdges={['top', 'bottom', 'left', 'right']}
    scrollViewProps={{ automaticallyAdjustKeyboardInsets: Platform.OS === 'ios' }} contentStyle={styles.page}>
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <Image aria-hidden resizeMode="contain" source={require('../assets/brand/logo-cajufinance.jpeg')} style={styles.logo} />
        <Text style={styles.brand}>CajuFinance</Text>
      </View>
      <SectionHeader title={title} description={description} />
      {children}
    </View>
  </ScreenContainer>;
}

export function PasswordField({ label, value, onChangeText, disabled, isNew }: {
  label: string; value: string; onChangeText: (value: string) => void; disabled?: boolean; isNew?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const action = visible ? 'Ocultar' : 'Mostrar';
  return <View style={styles.field}>
    <FormTextField label={label} value={value} onChangeText={onChangeText} disabled={disabled}
      secureTextEntry={!visible} autoCapitalize="none" autoComplete={isNew ? 'new-password' : 'current-password'}
      maxLength={128} />
    <View style={styles.reveal}>
      <SecondaryButton label={`${action} senha`} accessibilityLabel={`${action}: ${label}`}
        onPress={() => setVisible(!visible)} disabled={disabled} />
    </View>
  </View>;
}

export function EmailField({ value, onChangeText, disabled }: {
  value: string; onChangeText: (value: string) => void; disabled?: boolean;
}) {
  return <FormTextField label="E-mail" value={value} onChangeText={onChangeText} disabled={disabled}
    autoCapitalize="none" autoComplete="email" inputMode="email" maxLength={254} />;
}

export function useAuthAction(delayedMessage = 'A operação ainda não foi confirmada. Aguarde ou reabra o aplicativo para conferir o resultado.') {
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [delayed, setDelayed] = useState(false);
  const [error, setError] = useState<string>();
  const [feedback, setFeedback] = useState<string>();

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  async function run(action: () => Promise<void>, success?: string, onSuccess?: () => void) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setDelayed(false);
    setError(undefined);
    setFeedback(undefined);
    // Uma gravação nativa atrasada ainda pode terminar. Evite reenviar a alteração.
    timer.current = setTimeout(() => setDelayed(true), 20_000);
    try {
      Keyboard.dismiss();
      await action();
      if (mounted.current) {
        setFeedback(success);
        onSuccess?.();
      }
    } catch (cause) {
      if (mounted.current) {
        setError(cause instanceof AuthError ? cause.message : 'Não foi possível concluir a operação local. Tente novamente.');
      }
    } finally {
      clearTimeout(timer.current);
      inFlight.current = false;
      if (mounted.current) {
        setDelayed(false);
        setBusy(false);
      }
    }
  }

  return {
    busy, loading: busy && !delayed, feedback, run,
    error: error ?? (delayed ? delayedMessage : undefined),
  };
}

export function AuthFeedback({ error, feedback }: { error?: string; feedback?: string }) {
  if (error) return <Text accessibilityRole="alert" style={styles.error}>{error}</Text>;
  return feedback ? <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text> : null;
}

export const authStyles = StyleSheet.create({
  card: {
    ...borders.decorative, backgroundColor: colors.surface, borderRadius: radii.card,
    padding: layoutSpacing.cardPadding, gap: spacing.md,
  },
});

const styles = StyleSheet.create({
  page: { paddingVertical: spacing.xl, flexGrow: 1, justifyContent: 'center' },
  container: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: spacing.lg },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: { width: 48, height: 48, borderRadius: radii.field, backgroundColor: colors.surface },
  brand: { ...typography.body, color: colors.primaryAction, fontWeight: '700' },
  field: { gap: spacing.xs },
  reveal: { alignSelf: 'flex-start' },
  error: { ...typography.body, color: colors.danger },
  feedback: { ...typography.body, color: colors.success },
});
