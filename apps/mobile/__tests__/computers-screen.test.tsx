import { act, fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { CloudError } from '../src/core/cloud-client';
import { ComputersScreen } from '../src/features/computers/computers-screen';
import { makePc, makeService, renderScreens } from './support';

type Context = ReturnType<typeof makeService>;

async function openComputers(context: Context) {
  await renderScreens(
    context.service,
    { computers: ComputersScreen, panel: () => <Text>painel</Text> },
    '/computers',
  );
  return context.service;
}

const NOTEBOOK = makePc({ id: 'pc-2', name: 'NOTEBOOK', online: false });

function withoutPc() {
  const context = makeService('idle');
  context.setPc(null);
  return context;
}

it('goes straight to the panel when the account has only one computer', async () => {
  const service = await openComputers(withoutPc());

  expect(await screen.findByText('painel')).toBeTruthy();
  expect(service.choosePc.mock.calls).toEqual([[makePc()]]);
});

it('asks which computer to use when there are more', async () => {
  const context = withoutPc();
  context.service.listPcs.mockResolvedValue([makePc(), NOTEBOOK]);
  const service = await openComputers(context);

  expect(await screen.findByText('Ligado')).toBeTruthy();
  expect(screen.getByText('Desligado ou sem internet')).toBeTruthy();
  expect(service.choosePc).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('NOTEBOOK'));

  expect(service.choosePc.mock.calls).toEqual([[NOTEBOOK]]);
  expect(screen).toHavePathname('/panel');
});

it('explains how to add a computer, and finds it without being asked', async () => {
  jest.useFakeTimers();
  const context = withoutPc();
  // Primeiro nenhum; depois o PC recém-vinculado, que ainda não disse onde está.
  context.service.listPcs
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([makePc({ host: null, port: null })]);
  await openComputers(context);
  const wait = () => act(async () => void (await jest.advanceTimersByTimeAsync(4000)));

  expect(screen.getByText('Nenhum PC nesta conta ainda.')).toBeTruthy();
  expect(screen.getByText('1. No PC, abra o programa do Tapdeck.')).toBeTruthy();
  await wait();
  expect(screen.getByText('Abra o Tapdeck neste PC primeiro')).toBeTruthy();
  await wait();

  expect(screen).toHavePathname('/panel');
  jest.useRealTimers();
});

it('shows as on the computer this phone is connected to, even if the cloud does not know', async () => {
  const context = makeService('connected');
  context.service.listPcs.mockResolvedValue([makePc({ online: false })]);
  await openComputers(context);

  expect(await screen.findByText('Ligado')).toBeTruthy();
});

it('does not choose a computer that never said where it is', async () => {
  const context = withoutPc();
  context.service.listPcs.mockResolvedValue([makePc({ host: null, port: null, online: false })]);
  const service = await openComputers(context);

  const row = await screen.findByRole('button', { name: /PC-TESTE/ });
  await fireEvent.press(row);

  expect(row).toBeDisabled();
  expect(service.choosePc).not.toHaveBeenCalled();
});

it('offers another try when the list does not load', async () => {
  const context = makeService('connected');
  context.service.listPcs.mockRejectedValueOnce(new CloudError('UNREACHABLE'));
  await openComputers(context);

  expect(await screen.findByText(/O Tapdeck não respondeu/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Atualizar'));

  expect(await screen.findByText('Em uso')).toBeTruthy();
  expect(screen).toHavePathname('/computers');
});

it.each([
  ['UNREACHABLE', /mesmo Wi-Fi/],
  ['UNAUTHORIZED', /ainda não reconhece este celular/],
  ['PROTOCOL_MISMATCH', /versões diferentes/],
] as const)('explains the %s issue and lets the person try again', async (issue, message) => {
  const context = makeService('offline');
  context.service.getIssue.mockReturnValue(issue);
  const service = await openComputers(context);

  expect(await screen.findByText(message)).toBeTruthy();
  await fireEvent.press(screen.getByText('Reconectar'));

  expect(service.connect).toHaveBeenCalled();
});
