import { act, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { makeService } from './support';

// As rotas reais, com um serviço controlado pelo teste no lugar do mock.
const mockContext = makeService('idle');
jest.mock('../src/mocks/mock-deck-service', () => ({
  createMockDeckService: () => mockContext.service,
}));

// Sem cache, como no CI, o app é compilado dentro do próprio teste: 5 s não bastam.
jest.setTimeout(60_000);

const settle = () => act(async () => void (await jest.advanceTimersByTimeAsync(1000)));

it('follows the account and the computer, wherever the person is', async () => {
  process.env.EXPO_PUBLIC_TAPDECK_MOCK = '1';
  jest.useFakeTimers();
  const { service, setAccount, setPc } = mockContext;
  setAccount(null);
  setPc(null);
  await renderRouter('./app');
  await settle();
  expect(screen).toHavePathname('/login');

  // Um PC só: do login direto ao painel.
  await act(async () => setAccount({ name: 'Ana', email: 'ana@example.com' }));
  await settle();
  expect(service.choosePc).toHaveBeenCalledTimes(1);
  expect(screen).toHavePathname('/panel');

  // O PC foi desvinculado pela web.
  service.listPcs.mockResolvedValue([]);
  await act(async () => setPc(null));
  await settle();
  expect(screen).toHavePathname('/computers');
  expect(screen.getByText('Nenhum PC nesta conta ainda.')).toBeTruthy();

  // O celular foi removido pela web.
  await act(async () => setAccount(null));
  await settle();
  expect(screen).toHavePathname('/login');
  jest.useRealTimers();
});
