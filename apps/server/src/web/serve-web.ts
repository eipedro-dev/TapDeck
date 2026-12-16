import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';

const isApi = (path: string) => /^\/(api|socket\.io)(\/|$)/.test(path);

export const hasWeb = (webDir: string | undefined): webDir is string =>
  webDir !== undefined && existsSync(join(webDir, 'index.html'));

/** Entrega a central web no mesmo endereço da API. */
export function serveWeb(
  app: NestExpressApplication,
  webDir: string | undefined,
): void {
  app.use((_req: Request, res: Response, next: NextFunction) => {
    // Impede que outro site mostre a central dentro dele para enganar cliques.
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  if (!hasWeb(webDir)) return;

  app.useStaticAssets(webDir);
  // `/deck` é uma tela da web, não um arquivo: quem resolve é o roteador dela.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || isApi(req.path) || extname(req.path)) {
      return next();
    }
    res.sendFile('index.html', { root: webDir });
  });
}
