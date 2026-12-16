import { homedir, hostname } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';

export const DEFAULT_PORT = 3737;

const EnvSchema = z.object({
  TAPDECK_PORT: z.coerce.number().int().min(1).max(65535).default(DEFAULT_PORT),
  TAPDECK_DATA_DIR: z.string().min(1).optional(),
  TAPDECK_ADAPTER: z.enum(['windows', 'fake']).optional(),
  TAPDECK_HOST: z.ipv4().optional(),
});

export interface AppConfig {
  port: number;
  dataDir: string;
  adapter: 'windows' | 'fake';
  /** IP anunciado no QR. Sem valor, é detectado pelas interfaces de rede. */
  host?: string;
}

/** Nome do PC mostrado no celular. */
export const serverName = (): string => hostname().slice(0, 64) || 'PC';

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
  };
}
