import { Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { type CreatedInvite, Id, type Invite } from '@tapdeck/shared';
import { Access, UserId } from '../common/access';
import { InvitesService } from './invites.service';

@Controller('invites')
@Access('admin')
export class InvitesController {
  constructor(private readonly invites: InvitesService) {}

  @Get()
  list(): Promise<Invite[]> {
    return this.invites.list();
  }

  @Post()
  create(@UserId() userId: string): Promise<CreatedInvite> {
    return this.invites.create(userId);
  }

  @Delete(':id')
  @HttpCode(204)
  cancel(@Param('id', { schema: Id }) id: string): Promise<void> {
    return this.invites.cancel(id);
  }
}
