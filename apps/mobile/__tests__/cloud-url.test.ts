import Constants from 'expo-constants';
import { cloudUrl } from '../src/core/cloud-url';

jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: {} } }));

afterEach(() => {
  delete process.env.EXPO_PUBLIC_TAPDECK_CLOUD_URL;
  Constants.expoConfig!.hostUri = undefined;
});

it('uses the address compiled in the app', () => {
  process.env.EXPO_PUBLIC_TAPDECK_CLOUD_URL = 'https://tapdeck.example/';
  expect(cloudUrl()).toBe('https://tapdeck.example');
});

it('uses the computer that runs the app in development', () => {
  Constants.expoConfig!.hostUri = '192.168.0.5:8081';
  expect(cloudUrl()).toBe('http://192.168.0.5:3800');
});

it('falls back to this machine', () => {
  expect(cloudUrl()).toBe('http://localhost:3800');
});
