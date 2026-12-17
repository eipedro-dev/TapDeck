import {
  Global,
  Inject,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { type AppDatabase, DATABASE, openDatabase } from './database';

@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      inject: [APP_CONFIG],
      useFactory: ({ database }: AppConfig) => openDatabase(database),
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  onApplicationShutdown(): void {
    this.db.$client.close();
  }
}
