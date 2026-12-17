import {
  Global,
  Inject,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { type AppDatabase, DATABASE, openDatabase } from './database';
import { LinkStore } from './link-store';

@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      inject: [APP_CONFIG],
      useFactory: ({ dataDir }: AppConfig) => openDatabase(dataDir),
    },
    LinkStore,
  ],
  exports: [DATABASE, LinkStore],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  onApplicationShutdown(): void {
    this.db.$client.close();
  }
}
