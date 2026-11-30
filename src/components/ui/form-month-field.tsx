import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { borders, colors, minimumTouchTarget, radii, spacing, typography } from '@/theme';

import { PrimaryButton, SecondaryButton } from './buttons';
import { DateDraftField, DateSelectionModal, type DateDraftProps } from './date-field-layout';
import { FormTextField } from './form-fields';

const months = [
  ['01', 'Janeiro'], ['02', 'Fevereiro'], ['03', 'Março'], ['04', 'Abril'],
  ['05', 'Maio'], ['06', 'Junho'], ['07', 'Julho'], ['08', 'Agosto'],
  ['09', 'Setembro'], ['10', 'Outubro'], ['11', 'Novembro'], ['12', 'Dezembro'],
] as const;

export function FormMonthField(field: DateDraftProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const validYear = /^\d{4}$/.test(year) && year !== '0000';
  const close = () => setOpen(false);

  function show() {
    const draft = /^(0[1-9]|1[0-2])\/((?!0000)\d{4})$/.exec(field.value);
    const today = new Date();
    setMonth(draft?.[1] ?? String(today.getMonth() + 1).padStart(2, '0'));
    setYear(draft?.[2] ?? String(today.getFullYear()));
    setOpen(true);
  }

  return <>
    <DateDraftField {...field} withDay={false} open={show} />
    {open && <DateSelectionModal title={field.label} close={close}>
      <FormTextField label="Ano" placeholder="AAAA" inputMode="numeric" value={year}
        onChangeText={(value) => setYear(value.replace(/\D/g, '').slice(0, 4))}
        error={year.length === 4 && !validYear ? 'Informe um ano válido.' : undefined} />
      <View accessibilityRole="radiogroup" accessibilityLabel="Mês" style={styles.months}>
        {months.map(([number, name]) => (
          <Pressable key={number} accessibilityRole="radio" accessibilityLabel={name}
            accessibilityState={{ checked: number === month }} onPress={() => setMonth(number)}
            style={[styles.month, number === month && styles.selected]}>
            <Text style={[styles.label, number === month && styles.selectedLabel]}>{name}</Text>
          </Pressable>
        ))}
      </View>
      <PrimaryButton label="Confirmar" disabled={!validYear || field.disabled} onPress={() => {
        field.onChangeText(`${month}/${year}`);
        close();
      }} />
      <SecondaryButton label="Cancelar" onPress={close} />
    </DateSelectionModal>}
  </>;
}

const styles = StyleSheet.create({
  months: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  month: {
    ...borders.control,
    borderRadius: radii.field,
    minHeight: minimumTouchTarget,
    flexBasis: '30%',
    flexGrow: 1,
    padding: spacing.xxs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.primaryAction, borderColor: colors.primaryAction },
  label: { ...typography.label, textAlign: 'center', color: colors.text },
  selectedLabel: { color: colors.onPrimary },
});
