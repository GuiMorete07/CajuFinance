import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useSession } from '@/auth/session';
import { PrimaryButton, SecondaryButton } from '@/components/ui';
import { FormTextField } from '@/components/ui/form-fields';
import { AuthFeedback, AuthPage, EmailField, PasswordField, authStyles, useAuthAction } from './auth-ui';

export function LoginScreen() {
  const router = useRouter();
  const { cadastro } = useLocalSearchParams<{ cadastro?: string }>();
  const { login } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAuthAction('O login ainda está verificando a senha ou salvando a sessão. Aguarde a conclusão.');

  return <AuthPage title="Entrar" description="Acesse sua conta local.">
    <View style={authStyles.card}>
      <EmailField value={email} onChangeText={setEmail} disabled={action.busy} />
      <PasswordField label="Senha" value={password} onChangeText={setPassword} disabled={action.busy} />
      <AuthFeedback error={action.error} feedback={!action.busy && cadastro === 'concluido' ? 'Conta criada. Entre com seu e-mail e senha.' : undefined} />
      <PrimaryButton label="Entrar" disabled={action.busy} loading={action.loading} onPress={() => void action.run(async () => {
        await login(email, password);
        setPassword('');
      })} />
      <SecondaryButton label="Criar conta" onPress={() => router.push('/cadastro')} disabled={action.busy} />
    </View>
  </AuthPage>;
}

export function SignupScreen() {
  const router = useRouter();
  const { register } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const action = useAuthAction();

  return <AuthPage title="Criar conta" description="Sua conta fica neste dispositivo. Use uma senha exclusiva para o CajuFinance.">
    <View style={authStyles.card}>
      <FormTextField label="Nome completo" value={name} onChangeText={setName} disabled={action.busy}
        maxLength={100} autoCapitalize="words" autoComplete="name" />
      <EmailField value={email} onChangeText={setEmail} disabled={action.busy} />
      <PasswordField label="Senha" value={password} onChangeText={setPassword} disabled={action.busy} isNew />
      <PasswordField label="Confirmar senha" value={confirmation} onChangeText={setConfirmation} disabled={action.busy} isNew />
      <AuthFeedback {...action} />
      <PrimaryButton label="Cadastrar" disabled={action.busy} loading={action.loading} onPress={() => void action.run(
        () => register(name, email, password, confirmation),
        undefined,
        () => router.replace({ pathname: '/login', params: { cadastro: 'concluido' } }),
      )} />
      <SecondaryButton label="Voltar para entrar" onPress={() => router.replace('/login')} disabled={action.busy} />
    </View>
  </AuthPage>;
}
