import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { type AuthState, ChangePinInput, PinInput } from '@tapdeck/shared';
import type { Request, Response } from 'express';
import { ApiException } from '../common/api-exception';
import { isLoopback } from '../common/private-network';
import { AdminGuard } from './admin.guard';
import { AuthService, type LoginSource, SESSION_TTL_MS } from './auth.service';
import {
  clearSessionCookie,
  readSessionCookie,
  setSessionCookie,
} from './session-cookie';

const sourceOf = (request: Request): LoginSource =>
  isLoopback(request.socket.remoteAddress) ? 'this-pc' : 'network';

// `me`, `login` e `setup/pin` ficam sem guard de propósito: são o caminho até a sessão.
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('auth/me')
  me(@Req() request: Request): AuthState {
    return {
      configured: this.auth.isConfigured(),
      authenticated: this.auth.isValidSession(
        readSessionCookie(request.headers.cookie),
      ),
    };
  }

  /** Só no próprio PC: senão, o primeiro da rede a abrir o endereço viraria o dono. */
  @Post('setup/pin')
  @HttpCode(204)
  async setupPin(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body({ schema: PinInput }) { pin }: PinInput,
  ): Promise<void> {
    if (sourceOf(request) !== 'this-pc') {
      throw new ApiException('FORBIDDEN', 'Set the PIN on the PC itself');
    }
    const token = await this.auth.setupPin(pin);
    setSessionCookie(response, token, SESSION_TTL_MS);
  }

  @Post('auth/login')
  @HttpCode(204)
  async login(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body({ schema: PinInput }) { pin }: PinInput,
  ): Promise<void> {
    const token = await this.auth.login(pin, sourceOf(request));
    setSessionCookie(response, token, SESSION_TTL_MS);
  }

  @Post('auth/pin')
  @HttpCode(204)
  @UseGuards(AdminGuard)
  async changePin(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body({ schema: ChangePinInput }) input: ChangePinInput,
  ): Promise<void> {
    const token = await this.auth.changePin(input, sourceOf(request));
    setSessionCookie(response, token, SESSION_TTL_MS);
  }

  @Post('auth/logout')
  @HttpCode(204)
  @UseGuards(AdminGuard)
  logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): void {
    this.auth.logout(readSessionCookie(request.headers.cookie) ?? '');
    clearSessionCookie(response);
  }
}
