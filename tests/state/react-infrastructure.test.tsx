import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { createContext, StrictMode, useContext, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

test('renderiza um componente nativo e disponibiliza os matchers da biblioteca', async () => {
  await render(<Text>Aguardando</Text>);
  expect(screen.getByText('Aguardando')).toBeOnTheScreen();
});

test('observa atualização de um hook após act assíncrono', async () => {
  const { result } = await renderHook(() => useState(0));
  expect(result.current[0]).toBe(0);
  await act(async () => {
    result.current[1]((count) => count + 1);
  });
  expect(result.current[0]).toBe(1);
});

test('dois consumidores reagem à mesma atualização do contexto', async () => {
  const CountContext = createContext(0);

  function Consumer({ label }: { label: string }) {
    return <Text>{label}: {useContext(CountContext)}</Text>;
  }

  function Example() {
    const [count, setCount] = useState(0);
    return (
      <CountContext.Provider value={count}>
        <View>
          <Consumer label="Primeiro" />
          <Consumer label="Segundo" />
          <Pressable accessibilityRole="button" onPress={() => setCount((value) => value + 1)}>
            <Text>Incrementar</Text>
          </Pressable>
        </View>
      </CountContext.Provider>
    );
  }

  await render(<Example />);
  expect(screen.getByText('Primeiro: 0')).toBeOnTheScreen();
  expect(screen.getByText('Segundo: 0')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Incrementar' }));
  expect(screen.getByText('Primeiro: 1')).toBeOnTheScreen();
  expect(screen.getByText('Segundo: 1')).toBeOnTheScreen();
});

test('Strict Mode repete o ciclo de efeito e libera a inscrição na desmontagem', async () => {
  const events: string[] = [];
  const subscriptions = new Set<symbol>();

  function Probe() {
    useEffect(() => {
      const subscription = Symbol('inscrição');
      subscriptions.add(subscription);
      events.push('setup');
      return () => {
        subscriptions.delete(subscription);
        events.push('cleanup');
      };
    }, []);
    return <Text>Sonda</Text>;
  }

  const { unmount } = await render(
    <StrictMode>
      <Probe />
    </StrictMode>,
  );
  expect(events).toEqual(['setup', 'cleanup', 'setup']);
  expect(subscriptions.size).toBe(1);
  await unmount();
  expect(events).toEqual(['setup', 'cleanup', 'setup', 'cleanup']);
  expect(subscriptions.size).toBe(0);
  expect(screen.queryByText('Sonda')).toBeNull();
});
