import { z } from 'zod';
import { SecretCode } from './account';
import { PcLinkCode } from './pc-link';

/**
 * Links da web com um código dentro. Ele vai depois do `#`: o navegador não envia essa parte ao
 * servidor, então o código não fica em logs nem no cabeçalho `Referer`.
 */
const LINKS = {
  invite: { path: '/cadastro', key: 'convite', schema: SecretCode },
  passwordReset: { path: '/nova-senha', key: 'codigo', schema: SecretCode },
  pcLink: { path: '/vincular', key: 'codigo', schema: PcLinkCode },
} as const;
export type CloudLink = keyof typeof LINKS;

export function buildCloudLink(origin: string, link: CloudLink, code: string): string {
  const { path, key } = LINKS[link];
  return `${origin}${path}#${key}=${code}`;
}

/** Lê o código do `location.hash`. `null` se faltar ou não tiver o formato certo. */
export function readCloudLink(link: CloudLink, hash: string): string | null {
  const { key, schema } = LINKS[link];
  const value = hash
    .replace(/^#/, '')
    .split('&')
    .find((pair) => pair.startsWith(`${key}=`))
    ?.slice(key.length + 1);
  const code = schema.safeParse(value);
  return code.success ? code.data : null;
}

// ---------- QR que entra na conta pelo celular: tapdeck://login?code=... ----------

export const DEVICE_LOGIN_TTL_MS = 120_000;

export const DeviceLogin = z.object({
  /** Texto do QR. O código só aparece dentro dele. */
  qrPayload: z.string(),
  expiresAt: z.number().int(),
});
export type DeviceLogin = z.infer<typeof DeviceLogin>;

const LOGIN_PREFIX = 'tapdeck://login?code=';

export const buildLoginQr = (code: string): string => `${LOGIN_PREFIX}${code}`;

/**
 * O QR traz só o código. O endereço da nuvem está no app: um QR falso não consegue mandar o
 * celular para outro servidor.
 */
export function parseLoginQr(input: string): string | null {
  if (!input.startsWith(LOGIN_PREFIX)) return null;
  const code = SecretCode.safeParse(input.slice(LOGIN_PREFIX.length));
  return code.success ? code.data : null;
}
