import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiExceptionFilter } from '@tapdeck/server-common';
import { CloudIoAdapter } from './common/cloud-io.adapter';
import { sameOriginOnly } from './common/same-origin';
import { APP_CONFIG, type AppConfig } from './config/config';
import { serveWeb } from './web/serve-web';

/** Cabe um backup grande; nada além disso chega a ser lido. */
const MAX_BODY = '512kb';

/** Configuração global, igual na nuvem de verdade e nos testes. */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<AppConfig>(APP_CONFIG);
  app.disable('x-powered-by');
  app.set('trust proxy', config.proxyHops);
  app.useBodyParser('json', { limit: MAX_BODY });
  // Sem CORS: a web usa o mesmo endereço da API, e nenhum outro site tem o que fazer aqui.
  app.use(sameOriginOnly(config));
  serveWeb(app, config);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useWebSocketAdapter(new CloudIoAdapter(app, config));
  app.enableShutdownHooks();
}
