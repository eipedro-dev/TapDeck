import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common';
import { type Button, type ToggleId, toggleOf } from '@tapdeck/shared';
import { Subject } from 'rxjs';
import {
  PLATFORM_ADAPTER,
  type PlatformAdapter,
} from '../platform/platform-adapter';

/** O Windows leva um instante para aplicar a tecla. */
const SETTLE_MS = 150;
/** Percebe o som mudado pelo teclado ou pela barra do Windows. */
const READ_EVERY_MS = 1_000;
/** Sem aparelho de som, por exemplo. */
const RETRY_MS = 30_000;

/**
 * O que está ligado neste PC. O som é lido do Windows. O resto são atalhos de outros programas,
 * que não contam como estão: cada toque inverte o estado, que começa desligado.
 */
@Injectable()
export class TogglesService implements OnModuleDestroy {
  readonly changed = new Subject<void>();
  private readonly active = new Set<ToggleId>();
  private phones = 0;
  private timer: NodeJS.Timeout | undefined;

  constructor(
    @Inject(PLATFORM_ADAPTER) private readonly adapter: PlatformAdapter,
  ) {}

  list(): ToggleId[] {
    return [...this.active];
  }

  /** O botão executou. */
  pressed(button: Button): void {
    // Aumentar o volume também pode tirar o mudo.
    if (button.action.type === 'media') return this.readSoundIn(SETTLE_MS);
    const toggle = toggleOf(button);
    if (toggle) this.set(toggle, !this.active.has(toggle));
  }

  /** Só lê o som enquanto há celular para mostrar. */
  phoneConnected(): void {
    this.phones += 1;
    if (this.phones === 1) this.readSoundIn(0);
  }

  phoneDisconnected(): void {
    this.phones -= 1;
    if (this.phones === 0) clearTimeout(this.timer);
  }

  onModuleDestroy(): void {
    this.phones = 0;
    clearTimeout(this.timer);
  }

  private readSoundIn(delayMs: number): void {
    clearTimeout(this.timer);
    if (this.phones === 0) return;
    this.timer = setTimeout(() => void this.readSound(), delayMs);
  }

  private async readSound(): Promise<void> {
    try {
      this.set('sound', await this.adapter.isMuted());
      this.readSoundIn(READ_EVERY_MS);
    } catch {
      this.readSoundIn(RETRY_MS);
    }
  }

  private set(toggle: ToggleId, on: boolean): void {
    if (this.active.has(toggle) === on) return;
    if (on) this.active.add(toggle);
    else this.active.delete(toggle);
    this.changed.next();
  }
}
