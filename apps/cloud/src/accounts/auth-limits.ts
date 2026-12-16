import { Injectable } from '@nestjs/common';
import { ApiException, AttemptLock, RateLimiter } from '@tapdeck/server-common';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

/**
 * Freios contra tentativa e erro. Cada um cobre o ponto fraco do outro:
 * - por IP: quem testa muitas contas do mesmo lugar;
 * - por IP e e-mail: quem insiste em uma conta, com espera crescente;
 * - por e-mail: quem usa muitos IPs contra uma conta só. É folgado, para ninguém conseguir trancar
 *   a conta de outra pessoa só errando a senha dela.
 */
@Injectable()
export class AuthLimits {
  private readonly loginsByIp = new RateLimiter(30, 5 * MINUTE_MS);
  private readonly loginsByEmail = new RateLimiter(100, HOUR_MS);
  private readonly wrongPasswords = new AttemptLock();
  private readonly signupsByIp = new RateLimiter(10, HOUR_MS);
  private readonly resetsByIp = new RateLimiter(10, HOUR_MS);
  private readonly resetsByEmail = new RateLimiter(3, HOUR_MS);
  private readonly codesByIp = new RateLimiter(20, 5 * MINUTE_MS);
  private readonly refreshesByIp = new RateLimiter(120, MINUTE_MS);

  /** Chame antes de conferir a senha; com ela certa, chame `loggedIn`. */
  beforeLogin(ip: string, email: string): void {
    this.require(this.loginsByIp.allow(ip));
    const waitMs = this.wrongPasswords.begin(`${ip} ${email}`);
    if (waitMs > 0) {
      throw new ApiException('RATE_LIMITED', 'Too many attempts', {
        retryAfterSeconds: Math.ceil(waitMs / 1000),
      });
    }
    this.require(this.loginsByEmail.allow(email));
  }

  loggedIn(ip: string, email: string): void {
    this.wrongPasswords.succeed(`${ip} ${email}`);
  }

  beforeSignup(ip: string): void {
    this.require(this.signupsByIp.allow(ip));
  }

  /** Devolve se o e-mail ainda pode receber outra mensagem. */
  beforeResetMail(ip: string, email: string): boolean {
    this.require(this.resetsByIp.allow(ip));
    return this.resetsByEmail.allow(email);
  }

  /** Códigos curtos, do QR, do PC e do link de nova senha. */
  beforeCode(ip: string): void {
    this.require(this.codesByIp.allow(ip));
  }

  beforeRefresh(ip: string): void {
    this.require(this.refreshesByIp.allow(ip));
  }

  private require(allowed: boolean): void {
    if (!allowed) throw new ApiException('RATE_LIMITED', 'Too many attempts');
  }
}
