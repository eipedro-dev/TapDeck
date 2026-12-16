import { type DynamicModule, Module } from '@nestjs/common';
import { ActivityModule } from './activity/activity.module';
import { AuthModule } from './auth/auth.module';
import type { AppConfig } from './config/config';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { DevicesModule } from './devices/devices.module';
import { HealthController } from './health/health.controller';
import { LayoutModule } from './layout/layout.module';
import { LibraryModule } from './library/library.module';
import { PairingModule } from './pairing/pairing.module';
import { RealtimeModule } from './realtime/realtime.module';
import { ServerInfoController } from './server-info/server-info.controller';

@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot(config),
        DatabaseModule,
        AuthModule,
        DevicesModule,
        LayoutModule,
        LibraryModule,
        PairingModule,
        ActivityModule,
        RealtimeModule,
      ],
      controllers: [HealthController, ServerInfoController],
    };
  }
}
