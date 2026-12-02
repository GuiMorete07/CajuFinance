import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';

const mockAnimationEnd = jest.fn();

jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn(), hide: jest.fn() }));
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { elastic: jest.fn() },
    Keyframe: class {
      duration() { return this; }
      withCallback(callback: () => void) { mockAnimationEnd(callback); }
    },
  };
});
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (callback: (visible: boolean) => void, visible: boolean) => callback(visible),
}));

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

async function startSplash() {
  const { root } = await render(<AnimatedSplashOverlay />);
  if (!root) throw new Error('Splash não renderizado.');
  await fireEvent(root, 'layout');
}

test('oculta o splash nativo e remove a sobreposição ao terminar a animação', async () => {
  jest.mocked(SplashScreen.hideAsync).mockResolvedValue(undefined);
  await startSplash();

  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
  expect(SplashScreen.hide).not.toHaveBeenCalled();
  expect(mockAnimationEnd).toHaveBeenCalledTimes(1);
  await act(() => mockAnimationEnd.mock.calls[0][0]());
  expect(screen.toJSON()).toBeNull();
});

test('tenta ocultar novamente após rejeição e libera a interface mesmo sem callback da animação', async () => {
  jest.mocked(SplashScreen.hideAsync).mockRejectedValue(new Error('Falha nativa'));
  await startSplash();

  expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  expect(mockAnimationEnd).toHaveBeenCalledTimes(1);
  await act(() => { jest.advanceTimersByTime(1200); });
  expect(screen.toJSON()).toBeNull();
});

test('limita a espera pela chamada nativa e remove a sobreposição mesmo se a alternativa falhar', async () => {
  jest.mocked(SplashScreen.hideAsync).mockReturnValue(new Promise(() => {}));
  jest.mocked(SplashScreen.hide).mockImplementation(() => { throw new Error('Falha nativa'); });
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    await startSplash();
    await act(() => { jest.advanceTimersByTime(1500); });
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith('Não foi possível ocultar o splash nativo.');
    await act(() => { jest.advanceTimersByTime(1200); });
    expect(screen.toJSON()).toBeNull();
  } finally {
    warn.mockRestore();
  }
});
