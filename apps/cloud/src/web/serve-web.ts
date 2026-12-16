import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import type { AppConfig } from '../config/config';

const isApi = (path: string) => /^\/(api|socket\.io)(\/|$)/.test(path);
const YEAR_SECONDS = 365 * 24 * 60 * 60;

/**
 * Só código da própria web roda na página: um texto malicioso que escapasse para o HTML não
 * executaria nada. Os estilos embutidos vêm das bibliotecas de interface.
 */
const contentSecurityPolicy = (socketOrigin: string) =>
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${socketOrigin}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

/** Cabeçalhos de segurança e a central web, no mesmo endereço da API. */
export function serveWeb(
  app: NestExpressApplication,
  { origin, webDir }: Pick<AppConfig, 'origin' | 'webDir'>,
): void {
  const csp = contentSecurityPolicy(origin.replace(/^http/, 'ws'));
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (origin.startsWith('https://')) {
      res.setHeader(
        'Strict-Transport-Security',
        `max-age=${YEAR_SECONDS}; includeSubDomains`,
      );
    }
    // Respostas com dados da conta não ficam guardadas no navegador.
    if (isApi(req.path)) res.setHeader('Cache-Control', 'no-store');
    next();
  });
  if (!webDir || !existsSync(join(webDir, 'index.html'))) return;

  app.useStaticAssets(webDir);
  // `/deck` é uma tela da web, não um arquivo: quem resolve é o roteador dela.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || isApi(req.path) || extname(req.path)) {
      return next();
    }
    res.sendFile('index.html', { root: webDir });
  });
}
