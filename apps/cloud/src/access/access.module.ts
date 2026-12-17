import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AccountsModule } from '../accounts/accounts.module';
import { PcsModule } from '../pcs/pcs.module';
import { AccessGuard } from './access.guard';

@Module({
  imports: [AccountsModule, PcsModule],
  providers: [{ provide: APP_GUARD, useClass: AccessGuard }],
})
export class AccessModule {}
