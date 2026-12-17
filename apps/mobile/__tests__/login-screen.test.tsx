import { act, fireEvent, screen } from '@testing-library/react-native';
import { useCameraPermissions } from 'expo-camera';
import { Linking } from 'react-native';
import { CloudError } from '../src/core/cloud-client';
import { LoginScreen } from '../src/features/login/login-screen';
import { ScanScreen } from '../src/features/login/scan-screen';
import { makeService, renderScreens } from './support';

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

async function openLogin() {
  const { service } = makeService('idle');
  await renderScreens(service, { login: LoginScreen, scan: ScanScreen }, '/login');
  return service;
}

describe('e-mail and password', () => {
  const fill = async (email: string, password: string) => {
    await fireEvent.changeText(screen.getByLabelText('E-mail'), email);
    await fireEvent.changeText(screen.getByLabelText('Senha'), password);
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  };

  it('enters once, hiding what is typed as the password', async () => {
    const service = await openLogin();
    let finish = () => {};
    service.login.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(true);

    await fill(' Ana@Example.com ', 'uma senha longa');
    await fireEvent.press(screen.getByRole('button', { name: 'Entrando…' }));
    await act(async () => finish());

    expect(service.login.mock.calls).toEqual([
      [{ email: 'ana@example.com', password: 'uma senha longa' }],
    ]);
  });

  it('does not send something that is not an e-mail', async () => {
    const service = await openLogin();

    await fill('ana', 'uma senha longa');

    expect(screen.getByText('Confira o e-mail e a senha.')).toBeTruthy();
    expect(service.login).not.toHaveBeenCalled();
  });

  it.each([
    [new CloudError('UNAUTHORIZED'), 'E-mail ou senha incorretos.'],
    [new CloudError('RATE_LIMITED'), 'Muitas tentativas. Espere um pouco e tente de novo.'],
    [
      new CloudError('UNREACHABLE'),
      'O Tapdeck não respondeu. Confira a sua internet e tente de novo.',
    ],
    [new Error('unexpected'), 'Não foi possível entrar. Tente de novo.'],
  ])('explains %s, until the person types again', async (error, message) => {
    const service = await openLogin();
    service.login.mockRejectedValueOnce(error);

    await fill('ana@example.com', 'errada');
    expect(await screen.findByText(message)).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Senha'), 'outra');
    expect(screen.queryByText(message)).toBeNull();
  });
});

describe('QR code', () => {
  async function openScanner() {
    const service = await openLogin();
    await fireEvent.press(screen.getByRole('button', { name: 'Escanear QR Code' }));
    expect(screen).toHavePathname('/scan');
    return service;
  }

  const scan = (data: string) =>
    fireEvent(screen.getByTestId('camera'), 'barcodeScanned', { data });

  it('enters with the scanned code, once', async () => {
    mockPermission(true);
    const service = await openScanner();
    let finish = () => {};
    service.loginWithQr.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));

    const { onBarcodeScanned } = screen.getByTestId('camera').props;
    await act(async () => {
      onBarcodeScanned({ data: 'qr' });
      onBarcodeScanned({ data: 'qr' });
    });
    expect(screen.getByText('Entrando na sua conta…')).toBeTruthy();
    await act(async () => finish());

    expect(service.loginWithQr.mock.calls).toEqual([['qr']]);
  });

  it('stops on an error until the person asks to scan again', async () => {
    mockPermission(true);
    const service = await openScanner();
    service.loginWithQr.mockRejectedValueOnce(new CloudError('PAIRING_INVALID'));

    await scan('qr');
    expect(await screen.findByText(/não vale mais/)).toBeTruthy();
    expect(screen.getByTestId('camera').props.onBarcodeScanned).toBeUndefined();

    await fireEvent.press(screen.getByText('Escanear de novo'));
    await scan('qr');
    expect(service.loginWithQr).toHaveBeenCalledTimes(2);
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
});
