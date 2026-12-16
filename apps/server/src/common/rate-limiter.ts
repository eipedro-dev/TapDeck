/** Limite de tentativas por chave em janela fixa, em memória. */
export class RateLimiter {
  private readonly windows = new Map<
    string,
    { count: number; endsAt: number }
  >();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  allow(key: string): boolean {
    const now = Date.now();
    const current = this.windows.get(key);
    if (current && current.endsAt > now) {
      current.count += 1;
      return current.count <= this.limit;
    }
    // Aproveita a janela nova para esquecer as vencidas.
    for (const [other, { endsAt }] of this.windows) {
      if (endsAt <= now) this.windows.delete(other);
    }
    this.windows.set(key, { count: 1, endsAt: now + this.windowMs });
    return true;
  }
}
