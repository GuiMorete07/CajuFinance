import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ErrorState, ScreenContainer } from '@/components/ui';
import { layoutSpacing, spacing } from '@/theme';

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
});
