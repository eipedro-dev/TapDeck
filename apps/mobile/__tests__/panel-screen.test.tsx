import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert, Text, Vibration } from 'react-native';
import type { ConnectionStatus } from '../src/core/deck-service';
import { PanelScreen } from '../src/features/panel/panel-screen';
import { SettingsScreen } from '../src/features/settings/settings-screen';
import { layoutPager, makeButton, makePage, makeService, renderScreens } from './support';

const vibrate = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});

beforeEach(async () => {
  vibrate.mockClear();
  await AsyncStorage.clear();
});

async function renderPanel(context: ReturnType<typeof makeService>) {
  await renderScreens(
    context.service,
    { panel: PanelScreen, settings: SettingsScreen, computers: () => <Text>computadores</Text> },
    '/panel',
  );
  return context;
}

const toggle = async (label: string) => {
  await fireEvent.press(screen.getByText('Configurações'));
  await fireEvent(screen.getByLabelText(label), 'valueChange', false);
  await fireEvent.press(screen.getByText('Voltar ao painel'));
};

it.each<[ConnectionStatus, string]>([
  ['connected', 'Conectado'],
  ['connecting', 'Conectando…'],
  ['reconnecting', 'Reconectando…'],
  ['offline', 'Sem conexão com o PC'],
  ['idle', 'Sem conexão com o PC'],
])('shows the %s status as "%s"', async (status, label) => {
  await renderPanel(makeService(status));

  expect(await screen.findByText(label)).toBeTruthy();
});

it('shows a change made in the web without reloading the screen', async () => {
  const { changeLayout } = await renderPanel(makeService('connected'));
  await layoutPager();
  expect(screen.queryByText('Navegador')).toBeNull();

  await act(async () =>
    changeLayout([makePage(4, 3, { buttons: [makeButton({ label: 'Navegador' })] })]),
  );

  expect(screen.getByText('Navegador')).toBeTruthy();
  expect(screen.queryByText('Botão 1')).toBeNull();
});

it('sends the button id and vibrates when pressed', async () => {
  const { service } = await renderPanel(makeService('connected'));
  await layoutPager();

  await fireEvent.press(screen.getByRole('button', { name: 'Botão 1' }));

  expect(service.press.mock.calls).toEqual([['button-1']]);
  expect(vibrate).toHaveBeenCalledTimes(1);
});

it('outlines the button while the computer says it is on', async () => {
  const { setActiveToggles } = await renderPanel(
    makeService('connected', [makePage(4, 3, { buttons: [makeButton()] })]),
  );
  await layoutPager();
  expect(screen.queryByTestId('active-ring')).toBeNull();

  await act(async () => setActiveToggles(['sound']));
  expect(screen.getByTestId('active-ring')).toBeTruthy();

  await act(async () => setActiveToggles([]));
  expect(screen.queryByTestId('active-ring')).toBeNull();
});

it('does not vibrate when the setting is off', async () => {
  const { service } = await renderPanel(makeService('connected'));
  await layoutPager();
  await toggle('Vibração');

  await fireEvent.press(screen.getByRole('button', { name: 'Botão 1' }));

  expect(service.press).toHaveBeenCalledTimes(1);
  expect(vibrate).not.toHaveBeenCalled();
});

it('keeps the layout visible but disabled when the connection drops', async () => {
  const { service, setStatus } = await renderPanel(makeService('connected'));
  await layoutPager();

  await act(async () => setStatus('offline'));
  const button = screen.getByRole('button', { name: 'Botão 1' });
  await fireEvent.press(button);

  expect(button).toBeDisabled();
  expect(service.press).not.toHaveBeenCalled();
  expect(vibrate).not.toHaveBeenCalled();
});

it('hides the status indicator only while connected', async () => {
  const { setStatus } = await renderPanel(makeService('connected'));
  await layoutPager();
  await toggle('Indicador de status');

  expect(screen.queryByText('Conectado')).toBeNull();

  await act(async () => setStatus('offline'));
  expect(screen.getByText('Sem conexão com o PC')).toBeTruthy();
});

it('updates the title after a swipe without rendering the grid again', async () => {
  const cover = makeButton({ icon: { kind: 'image', assetId: 'cover' } });
  const { service } = await renderPanel(
    makeService('connected', [
      makePage(4, 3, { id: 'a', name: 'Principal', buttons: [cover] }),
      makePage(2, 3, { id: 'b', name: 'Mídia' }),
    ]),
  );
  await layoutPager();
  // Chamado uma vez por render da página: serve para contar renders.
  const rendersBefore = service.getImageSource.mock.calls.length;
  expect(screen.getByRole('header', { name: 'Principal' })).toBeTruthy();

  await fireEvent(screen.getByTestId('deck-pages'), 'momentumScrollEnd', {
    nativeEvent: { contentOffset: { x: 712, y: 0 } },
  });

  expect(screen.getByRole('header', { name: 'Mídia' })).toBeTruthy();
  expect(screen.getByLabelText('Página 2 de 2')).toBeTruthy();
  expect(service.getImageSource).toHaveBeenCalledTimes(rendersBefore);
});

it('tells the user when the action fails', async () => {
  const { service } = await renderPanel(makeService('connected'));
  service.press.mockRejectedValueOnce(new Error('socket closed'));
  await layoutPager();

  await fireEvent.press(screen.getByRole('button', { name: 'Botão 1' }));

  expect(await screen.findByText('Não foi possível executar. Tente de novo.')).toBeTruthy();
});

it('does not call a press ignored for being too fast a failure', async () => {
  const { service } = await renderPanel(makeService('connected'));
  service.press.mockResolvedValueOnce({ ok: false, errorCode: 'RATE_LIMITED', durationMs: 0 });
  await layoutPager();

  await fireEvent.press(screen.getByRole('button', { name: 'Botão 1' }));

  expect(screen.getByText('Pronto para enviar comandos')).toBeTruthy();
});

it('offers a retry when the layout fails to load', async () => {
  const context = makeService('connected');
  context.service.getLayout.mockRejectedValueOnce(new Error('timeout'));
  await renderPanel(context);

  await fireEvent.press(await screen.findByText('Tentar de novo'));

  expect(await screen.findByTestId('deck-pager')).toBeTruthy();
});

describe('without connection', () => {
  const cached = { revision: 1, pages: [makePage(4, 3, { name: 'Guardada' })] };

  it('shows the last deck, with nothing to press', async () => {
    const context = makeService('offline');
    context.service.getLayout.mockRejectedValue(new Error('offline'));
    context.service.getCachedLayout.mockResolvedValue(cached);
    await renderPanel(context);
    await layoutPager();

    const button = screen.getByRole('button', { name: 'Botão 1' });
    await fireEvent.press(button);

    expect(screen.getByRole('header', { name: 'Guardada' })).toBeTruthy();
    expect(button).toBeDisabled();
    expect(context.service.press).not.toHaveBeenCalled();
  });

  it('does not draw the grid again when the computer sends the same deck', async () => {
    const cover = makeButton({ icon: { kind: 'image', assetId: 'cover' } });
    const pages = [makePage(4, 3, { buttons: [cover] })];
    const context = makeService('connected', pages);
    context.service.getCachedLayout.mockResolvedValue({ revision: 1, pages });
    let answer = () => {};
    context.service.getLayout.mockReturnValue(
      new Promise((resolve) => (answer = () => resolve({ revision: 1, pages: [...pages] }))),
    );
    await renderPanel(context);
    await layoutPager();
    const draws = context.service.getImageSource.mock.calls.length;

    await act(async () => answer());

    expect(draws).toBeGreaterThan(0);
    expect(context.service.getImageSource).toHaveBeenCalledTimes(draws);
  });
});

describe('settings', () => {
  it('keeps the preferences for the next time the app opens', async () => {
    await renderPanel(makeService('connected'));
    await layoutPager();
    await toggle('Vibração');
    await screen.unmount();

    const { service } = await renderPanel(makeService('connected'));
    await layoutPager();
    await fireEvent.press(screen.getByRole('button', { name: 'Botão 1' }));

    expect(service.press).toHaveBeenCalled();
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('opens the list of computers', async () => {
    await renderPanel(makeService('connected'));
    await fireEvent.press(screen.getByText('Configurações'));
    await fireEvent.press(screen.getByText('Trocar de PC'));

    expect(screen).toHavePathname('/computers');
  });

  it('asks before leaving the account', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { service } = await renderPanel(makeService('connected'));
    await fireEvent.press(screen.getByText('Configurações'));
    expect(screen.getByText('Ana · ana@example.com')).toBeTruthy();

    await fireEvent.press(screen.getByText('Sair da conta'));
    expect(service.logout).not.toHaveBeenCalled();
    const confirm = alert.mock.calls[0]?.[2]?.find((button) => button.style === 'destructive');
    await act(async () => confirm?.onPress?.());

    expect(service.logout).toHaveBeenCalled();
  });
});
