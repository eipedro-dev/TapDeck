import type { SessionTokens } from '@tapdeck/shared';
import type { CookieOptions, Response } from 'express';
import type { AppConfig } from '../config/config';
import { ACCESS_TTL_MS } from './access-token';
import { SESSION_TTL_MS } from './sessions.service';

const ACCESS = 'tapdeck_access';
const REFRESH = 'tapdeck_refresh';
/** O refresh só acompanha os pedidos de sessão. */
const REFRESH_PATH = '/api/auth';

const read = (name: string, header = '') =>
  new RegExp(`(?:^|;\\s*)${name}=([\\w.-]+)`).exec(header)?.[1];

export const readAccessCookie = (header: string | undefined) =>
  read(ACCESS, header);
export const readRefreshCookie = (header: string | undefined) =>
  read(REFRESH, header);

/**
 * HttpOnly: nenhum script lê a sessão. SameSite=Strict: outro site não a envia. Secure: só vai por
 * HTTPS; fica de fora apenas no desenvolvimento, que usa HTTP.
 */
const options = ({ origin }: AppConfig, path: string): CookieOptions => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: origin.startsWith('https://'),
  path,
});

export function setSessionCookies(
  response: Response,
  config: AppConfig,
  { accessToken, refreshToken }: SessionTokens,
): void {
  response.cookie(ACCESS, accessToken, {
    ...options(config, '/'),
    maxAge: ACCESS_TTL_MS,
  });
  response.cookie(REFRESH, refreshToken, {
    ...options(config, REFRESH_PATH),
    maxAge: SESSION_TTL_MS.web,
  });
}

export function clearSessionCookies(
  response: Response,
  config: AppConfig,
): void {
  response.clearCookie(ACCESS, options(config, '/'));
  response.clearCookie(REFRESH, options(config, REFRESH_PATH));
}
