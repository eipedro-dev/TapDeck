import { Module } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { AppsScriptMailer } from './apps-script-mailer';
import { ConsoleMailer } from './console-mailer';
import { MAILER, type Mailer } from './mailer';

@Module({
  providers: [
    {
      provide: MAILER,
      inject: [APP_CONFIG],
      useFactory: ({ mail }: AppConfig): Mailer =>
        mail ? new AppsScriptMailer(mail) : new ConsoleMailer(),
    },
  ],
  exports: [MAILER],
})
export class MailModule {}
