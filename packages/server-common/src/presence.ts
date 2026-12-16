/** Conexões abertas por id: na reconexão, a nova pode chegar antes de a antiga cair. */
export class Presence {
  private readonly open = new Map<string, number>();

  has(id: string): boolean {
    return this.open.has(id);
  }

  ids(): string[] {
    return [...this.open.keys()];
  }

  add(id: string): void {
    this.open.set(id, (this.open.get(id) ?? 0) + 1);
  }

  remove(id: string): void {
    const left = (this.open.get(id) ?? 0) - 1;
    if (left > 0) this.open.set(id, left);
    else this.open.delete(id);
  }
}
