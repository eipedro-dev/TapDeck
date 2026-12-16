import { Inject, Injectable } from '@nestjs/common';
import { jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';
import type { SessionInfo } from '../common/access';
import { APP_CONFIG, type AppConfig } from '../config/config';

export const ACCESS_TTL_MS = 10 * 60_000;

const ALGORITHM = 'HS256';
const ISSUER = 'tapdeck-cloud';

const Claims = z.object({
  sub: z.string(),
  sid: z.string(),
  kind: z.enum(['web', 'mobile']),
});

/** JWT curto que diz de quem é a sessão. Não leva nome, e-mail nem permissões. */
@Injectable()
export class AccessTokens {
  private readonly key: Uint8Array;

  constructor(@Inject(APP_CONFIG) { jwtSecret }: AppConfig) {
    this.key = new TextEncoder().encode(jwtSecret);
  }

  sign({ userId, sessionId, kind }: SessionInfo): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({ sid: sessionId, kind })
      .setProtectedHeader({ alg: ALGORITHM })
      .setSubject(userId)
      .setIssuer(ISSUER)
      .setIssuedAt(now)
      .setExpirationTime(now + ACCESS_TTL_MS / 1000)
      .sign(this.key);
  }

  /** `undefined` se for falso, alterado ou vencido. */
  async read(token: string): Promise<SessionInfo | undefined> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        // Lista fechada: um token com outro algoritmo (`none`) nunca é aceito.
        algorithms: [ALGORITHM],
        issuer: ISSUER,
        requiredClaims: ['exp'],
        currentDate: new Date(Date.now()),
      });
      const { sub, sid, kind } = Claims.parse(payload);
      return { userId: sub, sessionId: sid, kind };
    } catch {
      return undefined;
    }
  }
}
