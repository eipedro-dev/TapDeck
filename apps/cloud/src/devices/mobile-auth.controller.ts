import { Body, Controller, HttpCode, Ip, Post } from '@nestjs/common';
import {
  MobileClaimInput,
  MobileLoginInput,
  type MobileSession,
  RefreshInput,
  type SessionTokens,
} from '@tapdeck/shared';
import { AuthLimits } from '../accounts/auth-limits';
import { SessionsService } from '../accounts/sessions.service';
import { Access } from '../common/access';
import { DeviceLoginService } from './device-login.service';

/**
 * Entrada pelo celular. Públicas, porque são o caminho até a sessão. Os tokens vão no corpo: o
 * aplicativo os guarda no armazenamento seguro do Android.
 */
@Controller('auth/mobile')
@Access('public')
export class MobileAuthController {
  constructor(
    private readonly logins: DeviceLoginService,
    private readonly sessions: SessionsService,
    private readonly limits: AuthLimits,
  ) {}

  @Post('login')
  @HttpCode(200)
  login(
    @Ip() ip: string,
    @Body({ schema: MobileLoginInput }) input: MobileLoginInput,
  ): Promise<MobileSession> {
    return this.logins.login(ip, input);
  }

  @Post('claim')
  @HttpCode(200)
  claim(
    @Ip() ip: string,
    @Body({ schema: MobileClaimInput }) input: MobileClaimInput,
  ): Promise<MobileSession> {
    this.limits.beforeCode(ip);
    return this.logins.claim(input);
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(
    @Ip() ip: string,
    @Body({ schema: RefreshInput }) { refreshToken }: RefreshInput,
  ): Promise<SessionTokens> {
    this.limits.beforeRefresh(ip);
    return this.sessions.refresh(refreshToken, 'mobile');
  }
}
