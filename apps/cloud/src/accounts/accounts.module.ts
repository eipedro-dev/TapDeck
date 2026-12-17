import { Module } from '@nestjs/common';
import { InvitesModule } from '../invites/invites.module';
import { LayoutModule } from '../layout/layout.module';
import { MailModule } from '../mail/mail.module';
import { AccessTokens } from './access-token';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { AuthLimits } from './auth-limits';
import { PasswordResetService } from './password-reset.service';
import { SessionRepository } from './session.repository';
import { SessionsService } from './sessions.service';
import { UserRepository } from './user.repository';

@Module({
  imports: [InvitesModule, LayoutModule, MailModule],
  controllers: [AccountsController],
  providers: [
    AccessTokens,
    AccountsService,
    AuthLimits,
    PasswordResetService,
    SessionRepository,
    SessionsService,
    UserRepository,
  ],
  exports: [AccountsService, AuthLimits, SessionsService],
})
export class AccountsModule {}
