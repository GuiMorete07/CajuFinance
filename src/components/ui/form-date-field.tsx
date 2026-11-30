import DateTimePicker from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform } from 'react-native';

import { civilDate, DomainError, type LocalDate } from '@/domain';
import { colors } from '@/theme';

import { PrimaryButton, SecondaryButton } from './buttons';
import { DateDraftField, DateSelectionModal, type DateDraftProps } from './date-field-layout';
import { dateInputValue, parseCivilDate, pickerDate } from './date-input';

type Props = DateDraftProps & {
  minimumDate?: LocalDate;
  latestDate?: () => LocalDate;
};

type Selection = {
  initial: Date;
  date: Date;
  minimum?: LocalDate;
  maximum?: LocalDate;
};

export function FormDateField({ minimumDate, latestDate, ...field }: Props) {
  const [selection, setSelection] = useState<Selection>();
  const [noAvailableDate, setNoAvailableDate] = useState(false);
  const close = () => setSelection(undefined);

  function open() {
    const maximum = latestDate?.();
    if (minimumDate && maximum && minimumDate > maximum) {
      setNoAvailableDate(true);
      return;
    }

    let date: LocalDate;
    try {
      date = parseCivilDate(field.value, 'date');
    } catch (error) {
      if (!(error instanceof DomainError)) throw error;
      date = maximum ?? civilDate(new Date());
    }
    if (minimumDate && date < minimumDate) date = minimumDate;
    if (maximum && date > maximum) date = maximum;
    const initial = pickerDate(date);
    setSelection({ initial, date: initial, minimum: minimumDate, maximum });
  }

  function confirm(date: Date) {
    if (!selection || field.disabled) return;
    const value = civilDate(date);
    if ((selection.minimum && value < selection.minimum) || (selection.maximum && value > selection.maximum)) return;
    field.onChangeText(dateInputValue(value));
    close();
  }

  const minimum = selection?.minimum && pickerDate(selection.minimum, 'start');
  const maximum = selection?.maximum && pickerDate(selection.maximum, 'end');
  return <>
    <DateDraftField {...field} withDay open={Platform.OS === 'web' ? undefined : open} />
    {noAvailableDate && <DateSelectionModal title="A data-base da conta é posterior a hoje"
      close={() => setNoAvailableDate(false)}>
      <SecondaryButton label="Fechar" onPress={() => setNoAvailableDate(false)} />
    </DateSelectionModal>}
    {selection && (Platform.OS === 'android' ? (
      <DateTimePicker value={selection.initial} mode="date" presentation="dialog" display="calendar"
        minimumDate={minimum} maximumDate={maximum}
        accentColor={colors.primaryAction} themeVariant="light"
        positiveButton={{ label: 'Confirmar' }} negativeButton={{ label: 'Cancelar' }}
        onValueChange={(_, date) => confirm(date)} onDismiss={close} />
    ) : (
      <DateSelectionModal title={field.label} close={close}>
        <DateTimePicker value={selection.date} mode="date" display="inline" locale="pt-BR"
          minimumDate={minimum} maximumDate={maximum}
          accentColor={colors.primaryAction} themeVariant="light" style={{ width: '100%' }}
          onValueChange={(_, date) => setSelection({ ...selection, date })} />
        <PrimaryButton label="Confirmar" onPress={() => confirm(selection.date)} />
        <SecondaryButton label="Cancelar" onPress={close} />
      </DateSelectionModal>
    ))}
  </>;
}
