import { type DynamicModule, Module } from '@nestjs/common';
import type { AppConfig } from './config/config';
import { ConfigModule } from './config/config.module';
import { HealthController } from './health/health.controller';
import { LayoutModule } from './layout/layout.module';
import { PairingModule } from './pairing/pairing.module';
import { RealtimeModule } from './realtime/realtime.module';

@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot(config),
        LayoutModule,
        PairingModule,
        RealtimeModule,
      ],
      controllers: [HealthController],
    };
  }
}
