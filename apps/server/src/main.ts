import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { loadConfig } from './config/config';
import { configureApp } from './configure-app';
import { PairingTerminal } from './pairing/pairing-terminal';

async function bootstrap() {
  const config = loadConfig();
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.forRoot(config),
  );
  configureApp(app);
  // Só IPv4: o filtro de rede local e o QR trabalham com IPv4.
  await app.listen(config.port, '0.0.0.0');
  app.get(PairingTerminal).start();
}
void bootstrap();
