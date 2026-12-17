import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiExceptionFilter } from '@tapdeck/server-common';
import { trustedRequestsOnly } from './common/private-network';
import { PrivateNetworkAdapter } from './realtime/private-network.adapter';

/** Configuração global, igual no servidor de verdade e nos testes. */
export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.use(trustedRequestsOnly);
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useWebSocketAdapter(new PrivateNetworkAdapter(app));
  app.enableShutdownHooks();
}
