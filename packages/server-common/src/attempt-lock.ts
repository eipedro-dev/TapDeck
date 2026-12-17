const FREE_ATTEMPTS = 5;
const FIRST_LOCK_MS = 30_000;
const MAX_LOCK_MS = 15 * 60_000;
/** Sem nenhuma tentativa por este tempo depois da espera, a contagem recomeça. */
const FORGET_MS = 60 * 60_000;

/** Bloqueio progressivo: a partir do 5º erro seguido, a espera dobra a cada novo erro. */
export class AttemptLock {
  private readonly attempts = new Map<string, { count: number; lockedUntil: number }>();

  /**
   * Registra uma tentativa e devolve quantos ms falta esperar (0 = pode tentar). Conta antes de
   * conferir a senha, para uma rajada em paralelo não escapar do limite.
   */
  begin(key: string): number {
    const now = Date.now();
    this.forgetOld(now);
    const current = this.attempts.get(key) ?? { count: 0, lockedUntil: 0 };
    if (current.lockedUntil > now) return current.lockedUntil - now;

    const count = current.count + 1;
    const doublings = count - FREE_ATTEMPTS;
    const lock = doublings < 0 ? 0 : Math.min(FIRST_LOCK_MS * 2 ** doublings, MAX_LOCK_MS);
    this.attempts.set(key, { count, lockedUntil: now + lock });
    return 0;
  }

  succeed(key: string): void {
    this.attempts.delete(key);
  }

  /** Sem isto, quem tentasse muitos e-mails diferentes encheria a memória. */
  private forgetOld(now: number): void {
    for (const [key, { lockedUntil }] of this.attempts) {
      if (lockedUntil + FORGET_MS <= now) this.attempts.delete(key);
    }
  }
}
