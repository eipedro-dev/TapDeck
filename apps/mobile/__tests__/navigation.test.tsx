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

it('goes from login to the panel, and back to login after leaving the account', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderRouter('./app');
  await runTimers();
  expect(screen).toHavePathname('/login');

  await fireEvent.changeText(screen.getByLabelText('E-mail'), 'ana@example.com');
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'errada');
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  await runTimers();
  expect(screen.getByText('E-mail ou senha incorretos.')).toBeTruthy();

  await fireEvent.press(screen.getByText('Escanear QR Code'));
  await runTimers();
  expect(screen).toHavePathname('/computers');

  await fireEvent.press(screen.getByText('PC-PEDRO'));
  await runTimers();
  expect(screen).toHavePathname('/panel');
  expect(screen.getByText('Conectado')).toBeTruthy();
  await layoutPager();
  expect(screen.getByRole('button', { name: 'Chrome' })).toBeEnabled();

  await fireEvent.press(screen.getByText('Configurações'));
  expect(screen).toHavePathname('/settings');
  await fireEvent.press(screen.getByText('Trocar de PC'));
  await runTimers();
  expect(screen).toHavePathname('/computers');
  expect(screen.getByText('Em uso')).toBeTruthy();
  await fireEvent.press(screen.getByText('Voltar ao painel'));
  expect(screen).toHavePathname('/panel');

  await fireEvent.press(screen.getByText('Configurações'));
  await fireEvent.press(screen.getByText('Sair da conta'));
  const confirm = alert.mock.calls[0]?.[2]?.find((button) => button.style === 'destructive');
  await act(async () => confirm?.onPress?.());
  await runTimers();

  expect(screen).toHavePathname('/login');
});

it('does not open a protected screen before login, even with a link', async () => {
  await renderRouter('./app', { initialUrl: '/settings' });
  await runTimers();

  expect(screen).toHavePathname('/login');
  expect(screen.queryByText('Sair da conta')).toBeNull();
});
