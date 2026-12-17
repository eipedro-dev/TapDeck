import {
  Body,
  Controller,
  HttpCode,
  Ip,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  PairingClaimInput,
  type PairingClaimResult,
  type PairingSession,
} from '@tapdeck/shared';
import { AdminGuard } from '../auth/admin.guard';
import { ApiException } from '../common/api-exception';
import { RateLimiter } from '../common/rate-limiter';
import { PairingService } from './pairing.service';

const CLAIM_LIMIT = 10;
const CLAIM_WINDOW_MS = 60_000;

@Controller('pairing')
export class PairingController {
  private readonly limiter = new RateLimiter(CLAIM_LIMIT, CLAIM_WINDOW_MS);

  constructor(private readonly pairing: PairingService) {}

  @Post()
  @UseGuards(AdminGuard)
  createSession(): PairingSession {
    return this.pairing.createSession();
  }

  // Sem guard de propósito: é aqui que o aparelho consegue o token.
  @Post('claim')
  @HttpCode(200)
  claim(
    @Ip() ip: string,
    @Body({ schema: PairingClaimInput }) input: PairingClaimInput,
  ): PairingClaimResult {
    if (!this.limiter.allow(ip)) {
      throw new ApiException('RATE_LIMITED', 'Too many attempts');
    }
    return this.pairing.claim(input);
  }
}
