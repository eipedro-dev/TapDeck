import { Module } from '@nestjs/common';
import { InviteRepository } from './invite.repository';
import { InvitesController } from './invites.controller';
import { InvitesService } from './invites.service';

@Module({
  controllers: [InvitesController],
  providers: [InviteRepository, InvitesService],
  exports: [InvitesService],
})
export class InvitesModule {}
