import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Ip,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiException } from '@tapdeck/server-common';
import {
  type Account,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
} from '@tapdeck/shared';
import type { Request, Response } from 'express';
import { Access, Session, type SessionInfo } from '../common/access';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { AccountsService } from './accounts.service';
import { AuthLimits } from './auth-limits';
import { PasswordResetService } from './password-reset.service';
import {
  clearSessionCookies,
  readRefreshCookie,
  setSessionCookies,
} from './session-cookies';
import { SessionsService } from './sessions.service';

/** Entrar e sair pelo navegador. Os tokens vão em cookies que a página não consegue ler. */
@Controller('auth')
export class AccountsController {
  constructor(
    private readonly accounts: AccountsService,
    private readonly sessions: SessionsService,
    private readonly resets: PasswordResetService,
    private readonly limits: AuthLimits,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get('me')
  @Access('account')
  me(@Session() { userId }: SessionInfo): Promise<Account> {
    return this.accounts.get(userId);
  }

  // As rotas públicas abaixo são o caminho até a sessão.

  @Post('signup')
  @Access('public')
  async signup(
    @Ip() ip: string,
    @Res({ passthrough: true }) response: Response,
    @Body({ schema: SignupInput }) input: SignupInput,
  ): Promise<Account> {
    const account = await this.accounts.signup(ip, input);
    await this.openSession(response, account);
    return account;
  }

  @Post('login')
  @HttpCode(200)
  @Access('public')
  async login(
    @Ip() ip: string,
    @Res({ passthrough: true }) response: Response,
    @Body({ schema: LoginInput }) input: LoginInput,
  ): Promise<Account> {
    const account = await this.accounts.verify(ip, input);
    await this.openSession(response, account);
    return account;
  }

  @Post('refresh')
  @HttpCode(204)
  @Access('public')
  async refresh(
    @Ip() ip: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.limits.beforeRefresh(ip);
    const token = readRefreshCookie(request.headers.cookie);
    if (!token) throw new ApiException('UNAUTHORIZED', 'No session');
    try {
      const tokens = await this.sessions.refresh(token, 'web');
      setSessionCookies(response, this.config, tokens);
    } catch (error) {
      clearSessionCookies(response, this.config);
      throw error;
    }
  }

  @Post('password/forgot')
  @HttpCode(204)
  @Access('public')
  forgotPassword(
    @Ip() ip: string,
    @Body({ schema: ForgotPasswordInput }) { email }: ForgotPasswordInput,
  ): void {
    this.resets.request(ip, email);
  }

  @Post('password/reset')
  @HttpCode(204)
  @Access('public')
  resetPassword(
    @Ip() ip: string,
    @Body({ schema: ResetPasswordInput }) input: ResetPasswordInput,
  ): Promise<void> {
    return this.resets.reset(ip, input);
  }

  @Post('password')
  @HttpCode(204)
  changePassword(
    @Ip() ip: string,
    @Session() session: SessionInfo,
    @Body({ schema: ChangePasswordInput }) input: ChangePasswordInput,
  ): Promise<void> {
    return this.accounts.changePassword(ip, session, input);
  }

  @Post('logout')
  @HttpCode(204)
  @Access('account')
  async logout(
    @Session() session: SessionInfo,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.sessions.end(session);
    clearSessionCookies(response, this.config);
  }

  private async openSession(response: Response, { id }: Account) {
    setSessionCookies(response, this.config, await this.sessions.open(id));
  }
}
