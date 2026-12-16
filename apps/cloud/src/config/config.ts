import { SecretCode } from '@tapdeck/shared';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createSecret } from '@tapdeck/server-common';
import { z } from 'zod';

export const DEFAULT_PORT = 3800;

const EnvSchema = z.object({
  NODE_ENV: z.string().optional(),
  /** O Render escolhe a porta e avisa por aqui. */
  PORT: z.coerce.number().int().min(1).max(65535).default(DEFAULT_PORT),
  TAPDECK_CLOUD_ORIGIN: z.url({ protocol: /^https?$/ }).optional(),
  /** O Render avisa por aqui o endereço que deu ao serviço. */
  RENDER_EXTERNAL_URL: z.url({ protocol: /^https$/ }).optional(),
  TAPDECK_CLOUD_DATABASE_URL: z.string().min(1).optional(),
  TAPDECK_CLOUD_DATABASE_TOKEN: z.string().min(1).optional(),
  TAPDECK_CLOUD_JWT_SECRET: z.string().min(32).optional(),
  TAPDECK_CLOUD_SETUP_INVITE: SecretCode.optional(),
  TAPDECK_CLOUD_MAIL_URL: z.url({ protocol: /^https$/ }).optional(),
  TAPDECK_CLOUD_MAIL_SECRET: z.string().min(16).optional(),
  TAPDECK_CLOUD_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
});
type Env = z.infer<typeof EnvSchema>;

/** Sem estas e sem um endereço HTTPS, a nuvem não sobe em produção. */
const REQUIRED_IN_PRODUCTION = [
  'TAPDECK_CLOUD_DATABASE_URL',
  'TAPDECK_CLOUD_JWT_SECRET',
  'TAPDECK_CLOUD_SETUP_INVITE',
  'TAPDECK_CLOUD_MAIL_URL',
  'TAPDECK_CLOUD_MAIL_SECRET',
] as const satisfies (keyof Env)[];

// Os caminhos são os mesmos a partir de `src/config` e de `dist/config`.
const WEB_DIR = resolve(__dirname, '../../../web/dist');
const DEV_DATABASE = resolve(__dirname, '../../data/cloud.db');

export interface AppConfig {
  production: boolean;
  port: number;
  /** Endereço público da web. Em produção, sempre HTTPS. */
  origin: string;
  database: { url: string; authToken?: string };
  jwtSecret: string;
  /** Convite do primeiro cadastro, que vira o administrador. Só vale sem nenhuma conta. */
  setupInvite: string;
  /** Sem valor, os e-mails aparecem no terminal. Nunca acontece em produção. */
  mail?: { url: string; secret: string };
  /** Quantos proxies da hospedagem ficam na frente: define de onde vem o IP de quem acessa. */
  proxyHops: number;
  /** Pasta com a central web compilada. Sem ela, só a API responde. */
  webDir?: string;
}

export const APP_CONFIG = Symbol('APP_CONFIG');

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    // Só o nome e o problema de cada variável: o valor pode ser um segredo.
    const problems = parsed.error.issues.map(
      ({ path, message }) => `- ${path.join('.')}: ${message}`,
    );
    throw new Error(`Configuração inválida:\n${problems.join('\n')}`);
  }
  const { data } = parsed;
  const production = data.NODE_ENV === 'production';
  const origin = data.TAPDECK_CLOUD_ORIGIN ?? data.RENDER_EXTERNAL_URL;
  if (production) requireProductionSettings(data, origin);

  return {
    production,
    port: data.PORT,
    origin: new URL(origin ?? `http://localhost:${data.PORT}`).origin,
    database: data.TAPDECK_CLOUD_DATABASE_URL
      ? {
          url: data.TAPDECK_CLOUD_DATABASE_URL,
          authToken: data.TAPDECK_CLOUD_DATABASE_TOKEN,
        }
      : { url: devDatabase() },
    // Fora de produção, um segredo novo a cada início: nada para guardar nem vazar.
    jwtSecret: data.TAPDECK_CLOUD_JWT_SECRET ?? createSecret(32),
    setupInvite: data.TAPDECK_CLOUD_SETUP_INVITE ?? createSecret(16),
    mail:
      data.TAPDECK_CLOUD_MAIL_URL && data.TAPDECK_CLOUD_MAIL_SECRET
        ? {
            url: data.TAPDECK_CLOUD_MAIL_URL,
            secret: data.TAPDECK_CLOUD_MAIL_SECRET,
          }
        : undefined,
    proxyHops: data.TAPDECK_CLOUD_PROXY_HOPS,
    webDir: WEB_DIR,
  };
}

function requireProductionSettings(env: Env, origin?: string): void {
  const missing = REQUIRED_IN_PRODUCTION.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Faltam variáveis de produção: ${missing.join(', ')}`);
  }
  if (!origin?.startsWith('https://')) {
    throw new Error('TAPDECK_CLOUD_ORIGIN precisa começar com https://');
  }
}

function devDatabase(): string {
  mkdirSync(dirname(DEV_DATABASE), { recursive: true });
  return `file:${DEV_DATABASE.replaceAll('\\', '/')}`;
}
