import { type ReactNode } from 'react';
import { Keyboard, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '@/theme';

import { SecondaryButton } from './buttons';
import { maskDateInput } from './date-input';
import { FormTextField } from './form-fields';

export type DateDraftProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  disabled?: boolean;
};

export function DateDraftField({ withDay, open, ...field }: DateDraftProps & {
  withDay: boolean;
  open?: () => void;
}) {
  return <View style={styles.field}>
    <FormTextField {...field} inputMode="numeric" placeholder={withDay ? 'DD/MM/AAAA' : 'MM/AAAA'}
      onChangeText={(value) => field.onChangeText(maskDateInput(value, field.value, withDay))} />
    {open && <View style={styles.action}>
      <SecondaryButton label={withDay ? 'Calendário' : 'Escolher mês'}
        accessibilityLabel={withDay ? `Abrir calendário: ${field.label}` : `Selecionar mês e ano: ${field.label}`}
        disabled={field.disabled} onPress={() => { Keyboard.dismiss(); open(); }} />
    </View>}
  </View>;
}

export function DateSelectionModal({ title, close, children }: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return <Modal transparent animationType="fade" onRequestClose={close}>
    <View style={styles.overlay}>
      <View style={styles.dialog} accessibilityViewIsModal>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {children}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  action: { alignSelf: 'flex-start', maxWidth: '100%' },
  overlay: { flex: 1, padding: spacing.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00000066' },
  dialog: { width: '100%', maxWidth: 460, maxHeight: '90%', backgroundColor: colors.surface, borderRadius: radii.card },
  content: { padding: spacing.sm, gap: spacing.sm },
  title: { ...typography.sectionTitle, color: colors.text },
});
