import { Inject, Injectable } from '@nestjs/common';
import { HandshakeAuth, PcState } from '@tapdeck/shared';
import { eq } from 'drizzle-orm';
import { Subject } from 'rxjs';
import { z } from 'zod';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { type AppDatabase, DATABASE } from './database';
import { activityOutbox, settings } from './schema';

const Link = z.object({
  cloudOrigin: z.string(),
  /** Identifica este PC para a nuvem. Fica na pasta de dados da pessoa, como uma sessão. */
  token: HandshakeAuth.shape.token,
});

type Key = 'link' | 'state';

/**
 * O vínculo deste PC com uma conta e a cópia do que ele precisa dela: o deck e os celulares
 * autorizados. Com a cópia, o toque funciona mesmo com a nuvem fora do ar.
 */
@Injectable()
export class LinkStore {
  /** A cópia mudou ou foi apagada. */
  readonly changed = new Subject<void>();
  private currentToken: string | null;
  private currentState: PcState | null;

  constructor(
    @Inject(DATABASE) private readonly db: AppDatabase,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {
    const link = this.read('link', Link);
    // O token vale em uma nuvem só: se o endereço mudou, ele não é enviado para a outra.
    const linked = link?.cloudOrigin === config.cloudOrigin;
    this.currentToken = linked ? link.token : null;
    this.currentState = linked ? this.read('state', PcState) : null;
  }

  /** `null`: este PC não está vinculado. */
  get token(): string | null {
    return this.currentToken;
  }

  /** `null` até a primeira cópia chegar. */
  get state(): PcState | null {
    return this.currentState;
  }

  /** Começa do zero: nada da conta anterior fica nem é enviado para a nova. */
  saveLink(token: string): void {
    const { cloudOrigin } = this.config;
    this.replace(token, () => this.write('link', { cloudOrigin, token }));
  }

  saveState(state: PcState): void {
    this.write('state', state);
    this.currentState = state;
    this.changed.next();
  }

  /** PC desvinculado: some o vínculo, a cópia e os toques que faltava contar. */
  clear(): void {
    this.replace(null);
  }

  private replace(token: string | null, write?: () => void): void {
    this.db.$client.transaction(() => {
      this.db.delete(settings).run();
      this.db.delete(activityOutbox).run();
      write?.();
    })();
    this.currentToken = token;
    this.currentState = null;
    this.changed.next();
  }

  /** Uma cópia estragada ou de outra versão conta como ausente: a nuvem manda de novo. */
  private read<T>(key: Key, schema: z.ZodType<T>): T | null {
    const row = this.db
      .select()
      .from(settings)
      .where(eq(settings.key, key))
      .get();
    if (!row) return null;
    try {
      return schema.parse(JSON.parse(row.value));
    } catch {
      return null;
    }
  }

  private write(key: Key, content: object): void {
    const value = JSON.stringify(content);
    this.db
      .insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } })
      .run();
  }
}
