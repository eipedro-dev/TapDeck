import { readFileSync } from 'node:fs';
import { homedir, hostname } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { isPrivateAddress } from '../common/private-network';

export const DEFAULT_PORT = 3737;

/** A nuvem em desenvolvimento (`pnpm start:cloud`). O programa publicado já vem com a de verdade. */
const DEV_CLOUD_URL = 'http://localhost:3800';

/** O token do PC vai para este endereço: fora da rede local, só com HTTPS. */
const CloudUrl = z
  .url({ protocol: /^https?$/, abort: true })
  .refine((value) => {
    const { protocol, hostname: host } = new URL(value);
    return (
      protocol === 'https:' || host === 'localhost' || isPrivateAddress(host)
    );
  }, 'use https://');

const EnvSchema = z.object({
  TAPDECK_PORT: z.coerce.number().int().min(1).max(65535).default(DEFAULT_PORT),
  TAPDECK_DATA_DIR: z.string().min(1).optional(),
  TAPDECK_ADAPTER: z.enum(['windows', 'fake']).optional(),
  TAPDECK_HOST: z.ipv4().optional(),
  TAPDECK_CLOUD_URL: CloudUrl.default(DEV_CLOUD_URL),
});

export interface AppConfig {
  port: number;
  dataDir: string;
  adapter: 'windows' | 'fake';
  /** IP que o celular usa. Sem valor, é detectado pelas interfaces de rede. */
  host?: string;
  /** Endereço da nuvem, sem caminho. */
  cloudOrigin: string;
}

export const { version: APP_VERSION } = JSON.parse(
  readFileSync(join(__dirname, '../../package.json'), 'utf8'),
) as { version: string };

/** Nome sugerido ao vincular. Depois, vale o que a pessoa escolher na web. */
export const computerName = (): string => hostname().slice(0, 64) || 'PC';

export const APP_CONFIG = Symbol('APP_CONFIG');

export function loadConfig(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
): AppConfig {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Configuração inválida:\n${z.prettifyError(parsed.error)}`);
  }
  const { data } = parsed;
  return {
    port: data.TAPDECK_PORT,
    dataDir: data.TAPDECK_DATA_DIR ?? join(env.APPDATA ?? homedir(), 'Tapdeck'),
    // Fora do Windows não há o que controlar: serve para desenvolver e testar.
    adapter:
      data.TAPDECK_ADAPTER ?? (platform === 'win32' ? 'windows' : 'fake'),
    host: data.TAPDECK_HOST,
    cloudOrigin: new URL(data.TAPDECK_CLOUD_URL).origin,
  };
}
