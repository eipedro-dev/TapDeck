import { type DynamicModule, Module } from '@nestjs/common';
import { AccessModule } from './access/access.module';
import type { AppConfig } from './config/config';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health/health.controller';
import { PcSyncModule } from './pc-sync/pc-sync.module';
import { WebModule } from './web/web.module';

@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      // Os demais módulos (contas, convites, deck, celulares, PCs) entram por estes.
      imports: [
        ConfigModule.forRoot(config),
        DatabaseModule,
        AccessModule,
        PcSyncModule,
        WebModule,
      ],
      controllers: [HealthController],
    };
  }
}
