import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Platform } from 'react-native';

import { FormDateField, FormMonthField } from '@/components/ui';
import { parseCivilDate, pickerDate } from '@/components/ui/date-input';
import { civilDate, localDate } from '@/domain';

jest.mock('@expo/ui/community/datetime-picker', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: (props: { value: Date }) => <View testID="calendario" {...props} />,
  };
});

afterEach(() => jest.restoreAllMocks());

function DateForm({ initial = '', minimum = '2024-02-01', latest = '2024-02-29' } = {}) {
  const [value, setValue] = useState(initial);
  return <FormDateField label="Data" value={value} onChangeText={setValue}
    minimumDate={localDate(minimum)} latestDate={() => localDate(latest)} />;
}

function MonthForm() {
  const [value, setValue] = useState('');
  return <FormMonthField label="Mês de referência" value={value} onChangeText={setValue} />;
}

test('insere barras ao digitar, aceita colagem e permite apagar a barra automática', async () => {
  await render(<DateForm />);
  const change = (value: string) => fireEvent.changeText(screen.getByLabelText('Data'), value);
  await change('29');
  expect(screen.getByDisplayValue('29/')).toBeOnTheScreen();
  await change('29/02');
  expect(screen.getByDisplayValue('29/02/')).toBeOnTheScreen();
  await change('29/02');
  expect(screen.getByDisplayValue('29/02')).toBeOnTheScreen();
  await change('29022024');
  expect(screen.getByDisplayValue('29/02/2024')).toBeOnTheScreen();
  await change('');
  expect(screen.getByDisplayValue('')).toBeOnTheScreen();
});

test('confirma o dia selecionado no iOS e mantém o texto parcial ao cancelar', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await render(<DateForm initial="24/" />);
  const open = () => fireEvent.press(screen.getByLabelText('Abrir calendário: Data'));
  const choose = (year: number, month: number, day: number) =>
    fireEvent(screen.getByTestId('calendario'), 'valueChange', {}, new Date(year, month - 1, day));

  await open();
  await choose(2024, 2, 29);
  await fireEvent.press(screen.getByLabelText('Cancelar'));
  expect(screen.getByDisplayValue('24/')).toBeOnTheScreen();

  await open();
  await choose(2024, 2, 29);
  await fireEvent.press(screen.getByLabelText('Confirmar'));
  expect(screen.getByDisplayValue('29/02/2024')).toBeOnTheScreen();
});

test('aplica os limites inclusivos e o cancelamento do diálogo no Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await render(<DateForm initial="31/03/2024" />);
  const open = () => fireEvent.press(screen.getByLabelText('Abrir calendário: Data'));
  await open();
  const picker = screen.getByTestId('calendario');
  expect(civilDate(picker.props.value)).toBe('2024-02-29');
  expect(civilDate(picker.props.minimumDate)).toBe('2024-02-01');
  expect(civilDate(picker.props.maximumDate)).toBe('2024-02-29');
  await fireEvent(picker, 'dismiss');
  expect(screen.getByDisplayValue('31/03/2024')).toBeOnTheScreen();
  await open();
  await fireEvent(screen.getByTestId('calendario'), 'valueChange', {}, new Date(2024, 1, 1));
  expect(screen.getByDisplayValue('01/02/2024')).toBeOnTheScreen();
});

test('informa quando a conta ainda não tem data elegível', async () => {
  await render(<DateForm minimum="2024-03-01" />);
  await fireEvent.press(screen.getByLabelText('Abrir calendário: Data'));
  expect(screen.getByText('A data-base da conta é posterior a hoje')).toBeOnTheScreen();
  expect(screen.queryByTestId('calendario')).toBeNull();
});

test('formata a competência, cancela sem alteração e confirma mês e ano válidos', async () => {
  await render(<MonthForm />);
  await fireEvent.changeText(screen.getByLabelText('Mês de referência'), '022024');
  const open = () => fireEvent.press(screen.getByLabelText('Selecionar mês e ano: Mês de referência'));
  await open();
  await fireEvent.press(screen.getByLabelText('Dezembro'));
  await fireEvent.changeText(screen.getByLabelText('Ano'), '0000');
  expect(screen.getByLabelText('Confirmar')).toBeDisabled();
  await fireEvent.press(screen.getByLabelText('Cancelar'));
  expect(screen.getByDisplayValue('02/2024')).toBeOnTheScreen();
  await open();
  await fireEvent.press(screen.getByLabelText('Dezembro'));
  await fireEvent.changeText(screen.getByLabelText('Ano'), '20301');
  expect(screen.getByLabelText('Confirmar')).toBeDisabled();
  expect(screen.getByDisplayValue('20301')).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Ano'), '2030');
  await fireEvent.press(screen.getByLabelText('Confirmar'));
  expect(screen.getByDisplayValue('12/2030')).toBeOnTheScreen();
});

test.each(['31/04/2026', '29/02/2023', '29/02/1900', '01/01/0000'])(
  'rejeita a data civil inválida %s', (value) => {
    expect(() => parseCivilDate(value, 'date')).toThrow();
  },
);

test.each(['29/02/2000', '29/02/2024', '01/01/0099'])(
  'preserva a data civil %s na conversão do seletor', (value) => {
    const date = parseCivilDate(value, 'date');
    expect(civilDate(pickerDate(date))).toBe(date);
  },
);
