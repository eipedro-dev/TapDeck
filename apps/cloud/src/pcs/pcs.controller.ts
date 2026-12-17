import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Ip,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ClaimPcLinkInput,
  Id,
  type Pc,
  PcLinkCodeInput,
  type PcLinkResult,
  type PendingPcLink,
  RenamePcInput,
  type StartedPcLink,
  StartPcLinkInput,
} from '@tapdeck/shared';
import { AccountsService } from '../accounts/accounts.service';
import { AuthLimits } from '../accounts/auth-limits';
import { Access, UserId } from '../common/access';
import { PcLinkService } from './pc-link.service';
import { PcsService } from './pcs.service';

@Controller('pcs')
export class PcsController {
  constructor(
    private readonly pcs: PcsService,
    private readonly links: PcLinkService,
    private readonly accounts: AccountsService,
    private readonly limits: AuthLimits,
  ) {}

  /** O celular também usa: é daqui que ele tira o endereço do PC. */
  @Get()
  @Access('account')
  list(@UserId() userId: string): Promise<Pc[]> {
    return this.pcs.list(userId);
  }

  @Patch(':id')
  rename(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: RenamePcInput }) { name }: RenamePcInput,
  ): Promise<Pc> {
    return this.pcs.rename(userId, id, name);
  }

  @Delete(':id')
  @HttpCode(204)
  unlink(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
  ): Promise<void> {
    return this.pcs.unlink(userId, id);
  }

  // Públicas: quem chama é um PC que ainda não tem conta. Sem a aprovação na web, não dão nada.

  @Post('link')
  @Access('public')
  startLink(
    @Ip() ip: string,
    @Body({ schema: StartPcLinkInput }) { name }: StartPcLinkInput,
  ): StartedPcLink {
    this.limits.beforeCode(ip);
    return this.links.start(name);
  }

  @Post('link/claim')
  @HttpCode(200)
  @Access('public')
  claimLink(
    @Ip() ip: string,
    @Body({ schema: ClaimPcLinkInput }) { secret }: ClaimPcLinkInput,
  ): Promise<PcLinkResult> {
    this.limits.beforeRefresh(ip);
    return this.links.claim(secret);
  }

  @Post('link/find')
  @HttpCode(200)
  findLink(
    @Ip() ip: string,
    @Body({ schema: PcLinkCodeInput }) { code }: PcLinkCodeInput,
  ): PendingPcLink {
    this.limits.beforeCode(ip);
    return this.links.find(code);
  }

  @Post('link/approve')
  @HttpCode(204)
  async approveLink(
    @Ip() ip: string,
    @UserId() userId: string,
    @Body({ schema: PcLinkCodeInput }) { code }: PcLinkCodeInput,
  ): Promise<void> {
    this.limits.beforeCode(ip);
    const { name } = await this.accounts.get(userId);
    this.links.approve({ userId, name }, code);
  }
}
