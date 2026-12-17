import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiException, RateLimiter } from '@tapdeck/server-common';
import { PcActivityInput, type PcState } from '@tapdeck/shared';
import { AccountsService } from '../accounts/accounts.service';
import { ActivityService } from '../activity/activity.service';
import { Access, PcId, UserId } from '../common/access';
import { DevicesService } from '../devices/devices.service';
import { LayoutService } from '../layout/layout.service';
import { PcsService } from '../pcs/pcs.service';

/** O que um PC vinculado busca e conta. Ele se identifica com o próprio token. */
@Controller('pc')
@Access('pc')
export class PcSyncController {
  private readonly limiter = new RateLimiter(120, 60_000);

  constructor(
    private readonly accounts: AccountsService,
    private readonly layout: LayoutService,
    private readonly devices: DevicesService,
    private readonly pcs: PcsService,
    private readonly activity: ActivityService,
  ) {}

  /** A cópia que o PC guarda: o deck e os celulares autorizados da conta dele. */
  @Get('state')
  async state(
    @UserId() userId: string,
    @PcId() pcId: string,
  ): Promise<PcState> {
    this.limit(pcId);
    const [account, layout, devices, pcs] = await Promise.all([
      this.accounts.get(userId),
      this.layout.getLayout(userId),
      this.devices.listAuthorized(userId),
      this.pcs.list(userId),
    ]);
    const pc = pcs.find(({ id }) => id === pcId);
    if (!pc) throw new ApiException('UNAUTHORIZED', 'Unknown PC');
    return {
      pcId,
      pcName: pc.name,
      accountName: account.name,
      layout,
      devices,
    };
  }

  @Post('activity')
  @HttpCode(204)
  record(
    @UserId() userId: string,
    @PcId() pcId: string,
    @Body({ schema: PcActivityInput }) { entries }: PcActivityInput,
  ): Promise<void> {
    this.limit(pcId);
    return this.activity.record(userId, entries);
  }

  private limit(pcId: string): void {
    if (!this.limiter.allow(pcId)) {
      throw new ApiException('RATE_LIMITED', 'Too many requests');
    }
  }
}
