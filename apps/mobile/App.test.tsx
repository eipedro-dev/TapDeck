import { fireEvent, render, screen } from '@testing-library/react-native';
import App from './App';

// O Reanimated depende de código nativo que não existe no Jest; mocka só o que a tela usa.
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    useSharedValue: (value: unknown) => ({ value }),
    useAnimatedStyle: (style: () => unknown) => style(),
    withSpring: (value: unknown) => value,
    withTiming: (value: unknown) => value,
  };
});

it('renders the spike screen and opens the button grid', async () => {
  await render(<App />);
  expect(screen.getByText('S2 rede')).toBeTruthy();
  expect(screen.getByText('S3 QR')).toBeTruthy();

  await fireEvent.press(screen.getByText('S4 grade'));
  expect(screen.getByText('Botão 24')).toBeTruthy();
});
