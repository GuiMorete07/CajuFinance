import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { LocalProfile } from '@/auth/local-auth';
import { useSession } from '@/auth/session';
import { PrimaryButton, SecondaryButton, SectionHeader } from '@/components/ui';
import { FormTextField } from '@/components/ui/form-fields';
import { colors, radii, spacing, typography } from '@/theme';
import { AuthFeedback, AuthPage, EmailField, PasswordField, authStyles, useAuthAction } from './auth-ui';

export function ProfileScreen() {
  const { user } = useSession();
  return user ? <Profile key={user.id} user={user} /> : null;
}

function Profile({ user }: { user: LocalProfile }) {
  const router = useRouter();
  const { updateProfile, changePassword, logout } = useSession();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const personal = useAuthAction();
  const credentials = useAuthAction();
  const signout = useAuthAction();
  const busy = personal.busy || credentials.busy || signout.busy;
  const parts = user.name.split(' ');
  const initials = parts.length > 1
    ? `${Array.from(parts[0])[0] ?? ''}${Array.from(parts[parts.length - 1])[0] ?? ''}`
    : Array.from(parts[0]).slice(0, 2).join('');

  return <AuthPage title="Meu perfil">
    <View style={[authStyles.card, styles.identity]}>
      <Text aria-hidden style={styles.avatar}>{initials.toLocaleUpperCase('pt-BR')}</Text>
      <View style={styles.identityText}>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
      </View>
    </View>
    <View style={authStyles.card}>
      <SectionHeader title="Dados pessoais" />
      <FormTextField label="Nome completo" value={name} onChangeText={setName} disabled={busy}
        maxLength={100} autoCapitalize="words" />
      <EmailField value={email} onChangeText={setEmail} disabled={busy} />
      <AuthFeedback {...personal} />
      <PrimaryButton label="Salvar dados" loading={personal.loading} disabled={busy}
        onPress={() => void personal.run(() => updateProfile(name, email), 'Dados pessoais atualizados.')} />
    </View>
    <View style={authStyles.card}>
      <SectionHeader title="Alterar senha" />
      <PasswordField label="Senha atual" value={current} onChangeText={setCurrent} disabled={busy} />
      <PasswordField label="Nova senha" value={password} onChangeText={setPassword} disabled={busy} isNew />
      <PasswordField label="Confirmar nova senha" value={confirmation} onChangeText={setConfirmation} disabled={busy} isNew />
      <AuthFeedback {...credentials} />
      <PrimaryButton label="Salvar nova senha" loading={credentials.loading} disabled={busy}
        onPress={() => void credentials.run(async () => {
          await changePassword(current, password, confirmation);
          setCurrent(''); setPassword(''); setConfirmation('');
        }, 'Senha atualizada.')} />
    </View>
    <AuthFeedback {...signout} />
    <SecondaryButton label="Sair da conta" disabled={busy} onPress={() => void signout.run(logout)} />
    <SecondaryButton label="Voltar ao início" disabled={busy} onPress={() => router.replace('/')} />
  </AuthPage>;
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identityText: { flex: 1 },
  avatar: { ...typography.cardValue, color: colors.onPrimary, backgroundColor: colors.primaryAction,
    borderRadius: radii.pill, textAlign: 'center', padding: spacing.sm, minWidth: 56 },
  name: { ...typography.button, color: colors.text },
  email: { ...typography.body, color: colors.textMuted },
});
