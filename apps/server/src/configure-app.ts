import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiExceptionFilter } from './common/api-exception.filter';
import { privateNetworkOnly } from './common/private-network';
import { PrivateNetworkAdapter } from './realtime/private-network.adapter';

/** Configuração global, igual no servidor de verdade e nos testes. */
export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.use(privateNetworkOnly);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useWebSocketAdapter(new PrivateNetworkAdapter(app));
  app.enableShutdownHooks();
}
