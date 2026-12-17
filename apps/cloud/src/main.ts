import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { buildCloudLink } from '@tapdeck/shared';
import { AccountsService } from './accounts/accounts.service';
import { AppModule } from './app.module';
import { loadConfig } from './config/config';
import { configureApp } from './configure-app';

async function bootstrap() {
  const config = loadConfig();
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.forRoot(config),
  );
  configureApp(app);
  await app.listen(config.port);

  const logger = new Logger('Tapdeck');
  logger.log(`No ar: ${config.origin}`);
  if (!(await app.get(AccountsService).needsFirstAccount())) return;
  // Em produção, o código é um segredo da hospedagem e não aparece nos logs.
  logger.log(
    config.production
      ? 'Nenhuma conta ainda. Use o código de TAPDECK_CLOUD_SETUP_INVITE.'
      : `Crie a primeira conta: ${buildCloudLink(config.origin, 'invite', config.setupInvite)}`,
  );
}
void bootstrap();
