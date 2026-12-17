import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiExceptionFilter } from './common/api-exception.filter';
import { trustedRequestsOnly } from './common/private-network';
import { APP_CONFIG, type AppConfig } from './config/config';
import { PrivateNetworkAdapter } from './realtime/private-network.adapter';
import { serveWeb } from './web/serve-web';

/** Configuração global, igual no servidor de verdade e nos testes. */
export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.use(trustedRequestsOnly);
  serveWeb(app, app.get<AppConfig>(APP_CONFIG).webDir);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useWebSocketAdapter(new PrivateNetworkAdapter(app));
  app.enableShutdownHooks();
}
