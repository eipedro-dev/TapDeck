import type { Response } from 'express';

const NAME = 'tapdeck_session';

/**
 * HttpOnly: nenhum script lê a sessão. SameSite=Strict: outro site não a envia. Sem `Secure`
 * porque a rede local usa HTTP (ARCHITECTURE §8.2).
 */
const OPTIONS = { httpOnly: true, sameSite: 'strict', path: '/' } as const;

export const readSessionCookie = (header: string | undefined) =>
  new RegExp(`(?:^|;\\s*)${NAME}=([\\w-]+)`).exec(header ?? '')?.[1];

export const setSessionCookie = (
  response: Response,
  token: string,
  maxAge: number,
) => response.cookie(NAME, token, { ...OPTIONS, maxAge });

export const clearSessionCookie = (response: Response) =>
  response.clearCookie(NAME, OPTIONS);
