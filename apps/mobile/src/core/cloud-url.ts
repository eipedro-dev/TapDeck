import Constants from 'expo-constants';

const DEV_CLOUD_PORT = 3800;

/**
 * Endereço da nuvem, compilado no app. Ele nunca vem de um QR: um código falso não consegue mandar
 * a senha para outro servidor. No desenvolvimento, é o computador que roda o `pnpm dev:mobile`.
 */
export function cloudUrl(): string {
  const configured = process.env.EXPO_PUBLIC_TAPDECK_CLOUD_URL;
  if (configured) return configured.replace(/\/+$/, '');
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${devHost}:${DEV_CLOUD_PORT}`;
}
