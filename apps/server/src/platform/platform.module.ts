import { Module } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { FakePlatformAdapter } from './fake-platform-adapter';
import { PLATFORM_ADAPTER } from './platform-adapter';
import { WindowsPlatformAdapter } from './windows/windows-platform-adapter';

@Module({
  providers: [
    {
      provide: PLATFORM_ADAPTER,
      inject: [APP_CONFIG],
      useFactory: ({ adapter }: AppConfig) =>
        adapter === 'windows'
          ? new WindowsPlatformAdapter()
          : new FakePlatformAdapter(),
    },
  ],
  exports: [PLATFORM_ADAPTER],
})
export class PlatformModule {}
