import { type DynamicModule, Module } from '@nestjs/common';
import { CloudLinkModule } from './cloud-link/cloud-link.module';
import type { AppConfig } from './config/config';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health/health.controller';
import { LayoutModule } from './layout/layout.module';
import { RealtimeModule } from './realtime/realtime.module';

@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot(config),
        DatabaseModule,
        LayoutModule,
        RealtimeModule,
        CloudLinkModule,
      ],
      controllers: [HealthController],
    };
  }
}
