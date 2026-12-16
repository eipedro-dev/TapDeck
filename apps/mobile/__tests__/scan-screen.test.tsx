import { act, fireEvent, screen } from '@testing-library/react-native';
import { useCameraPermissions } from 'expo-camera';
import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { Linking, Text } from 'react-native';
import { DeckProvider } from '../src/core/deck-provider';
import { PairingError } from '../src/core/deck-service';
import { PairingScreen } from '../src/features/pairing/pairing-screen';
import { ScanScreen } from '../src/features/pairing/scan-screen';
import { makeService } from './support';

jest.mock('expo-camera', () => ({
  CameraView: require('react-native').View,
  useCameraPermissions: jest.fn(),
}));

const requestPermission = jest.fn();
const mockPermission = (granted: boolean, canAskAgain = true) =>
  jest
    .mocked(useCameraPermissions)
    .mockReturnValue([{ granted, canAskAgain }, requestPermission] as never);

beforeEach(() => jest.clearAllMocks());

async function openScanner() {
  const context = makeService('idle');
  await renderRouter(
    {
      _layout: () => <Stack />,
      pair: PairingScreen,
      scan: ScanScreen,
      panel: () => <Text>painel</Text>,
    },
    {
      initialUrl: '/pair',
      wrapper: ({ children }: { children: ReactNode }) => (
        <DeckProvider service={context.service}>{children}</DeckProvider>
      ),
    },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Escanear QR Code' }));
  expect(screen).toHavePathname('/scan');
  return context.service;
}

const scan = (data: string) => fireEvent(screen.getByTestId('camera'), 'barcodeScanned', { data });

it('pairs with the scanned code once and opens the panel', async () => {
  mockPermission(true);
  const service = await openScanner();
  let finish = () => {};
  service.pair.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));

  const { onBarcodeScanned } = screen.getByTestId('camera').props;
  await act(async () => {
    onBarcodeScanned({ data: 'qr' });
    onBarcodeScanned({ data: 'qr' });
  });
  expect(screen.getByText('Conectando ao PC…')).toBeTruthy();
  await act(async () => finish());

  expect(service.pair.mock.calls).toEqual([['qr']]);
  expect(screen).toHavePathname('/panel');
});

it('stops on an error until the user asks to scan again', async () => {
  mockPermission(true);
  const service = await openScanner();
  service.pair.mockRejectedValueOnce(new PairingError('UNREACHABLE'));

  await scan('qr');
  expect(await screen.findByText(/Não encontramos o PC/)).toBeTruthy();
  expect(screen.getByTestId('camera').props.onBarcodeScanned).toBeUndefined();

  await fireEvent.press(screen.getByText('Escanear de novo'));
  await scan('qr');
  expect(service.pair).toHaveBeenCalledTimes(2);
});

it('asks for the camera permission', async () => {
  mockPermission(false);
  await openScanner();

  expect(screen.queryByTestId('camera')).toBeNull();
  await fireEvent.press(screen.getByText('Permitir câmera'));

  expect(requestPermission).toHaveBeenCalled();
});

it('opens the system settings when the permission is blocked', async () => {
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  mockPermission(false, false);
  await openScanner();

  await fireEvent.press(screen.getByText('Abrir ajustes'));

  expect(openSettings).toHaveBeenCalled();
});
