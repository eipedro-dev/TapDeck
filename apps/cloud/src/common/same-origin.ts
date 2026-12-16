import type { ApiErrorBody } from '@tapdeck/shared';
import type { NextFunction, Request, Response } from 'express';
import type { IncomingMessage } from 'node:http';
import type { AppConfig } from '../config/config';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/**
 * Barra pedidos vindos de outros sites (CSRF), junto com o `SameSite=Strict` dos cookies. O celular
 * e o PC não enviam `Origin` nem cookie. Um pedido com cookie que muda algo precisa dizer de onde
 * veio, e todo navegador diz.
 */
export function isSameOrigin(
  { headers, method = 'GET' }: IncomingMessage,
  { origin: allowed, production }: Pick<AppConfig, 'origin' | 'production'>,
): boolean {
  const { origin, host, cookie } = headers;
  if (origin === undefined) return !cookie || SAFE_METHODS.includes(method);
  if (origin === allowed) return true;
  // No desenvolvimento, a web também abre pelo Vite, em outra porta, que repassa os pedidos.
  return !production && origin === `http://${host}`;
}

export const sameOriginOnly =
  (config: AppConfig) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (isSameOrigin(req, config)) return next();
    const body: ApiErrorBody = { code: 'FORBIDDEN', message: 'Other origin' };
    res.status(403).json(body);
  };
