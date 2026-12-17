import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { layoutPager } from './support';

// Roda o app inteiro, com as rotas reais e o serviço mock.
// Sem cache, como no CI, o app é compilado dentro do próprio teste: 5 s não bastam.
jest.setTimeout(60_000);

beforeEach(() => {
  process.env.EXPO_PUBLIC_TAPDECK_MOCK = '1';
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

const runTimers = () => act(async () => void (await jest.advanceTimersByTimeAsync(3000)));

it('goes from pairing to the panel, and back to pairing after forgetting the computer', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderRouter('./app');
  await runTimers();
  expect(screen).toHavePathname('/pair');

  await fireEvent.changeText(screen.getByLabelText('Código de pareamento'), '123');
  await fireEvent.press(screen.getByText('Conectar'));
  expect(screen.getByText('Digite os 6 números do código.')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Código de pareamento'), '000000');
  await fireEvent.press(screen.getByText('Conectar'));
  await runTimers();
  expect(screen.getByText('Código inválido. Confira e tente de novo.')).toBeTruthy();

  await fireEvent.press(screen.getByText('Escanear QR Code'));
  await runTimers();
  expect(screen).toHavePathname('/panel');
  expect(screen.getByText('Conectado')).toBeTruthy();
  await layoutPager();
  expect(screen.getByRole('button', { name: 'Chrome' })).toBeEnabled();

  await fireEvent.press(screen.getByText('Configurações'));
  expect(screen).toHavePathname('/settings');

  await fireEvent.press(screen.getByText('Esquecer computador'));
  const confirm = alert.mock.calls[0]?.[2]?.find((button) => button.style === 'destructive');
  await act(async () => confirm?.onPress?.());
  await runTimers();

  expect(screen).toHavePathname('/pair');
  expect(screen.getByText('Nenhum computador pareado')).toBeTruthy();
  expect(screen.queryByText('Voltar ao painel')).toBeNull();
});
