import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { LinkTerminal } from './cloud-link/link-terminal';
import { loadConfig } from './config/config';
import { configureApp } from './configure-app';

async function bootstrap() {
  const config = loadConfig();
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.forRoot(config),
    // Quem usa vê as mensagens da janela, não os detalhes do framework.
    { logger: ['warn', 'error', 'fatal'] },
  );
  configureApp(app);
  // Só IPv4: o filtro de rede local e o endereço anunciado trabalham com IPv4.
  await app.listen(config.port, '0.0.0.0');
  app.get(LinkTerminal).start();
}

bootstrap().catch((error: NodeJS.ErrnoException) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? '\nO Tapdeck já está aberto neste PC. Use a outra janela ou feche-a antes.'
      : error,
  );
  process.exit(1);
});
