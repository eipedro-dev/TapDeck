import { Injectable } from '@nestjs/common';
import { hashSecret, Presence } from '@tapdeck/server-common';
import type { AuthorizedDevice } from '@tapdeck/shared';
import { Subject } from 'rxjs';
import { LinkStore } from '../database/link-store';

/**
 * Quem pode acionar este PC: só os celulares que a nuvem listou para a conta dona dele. O PC nunca
 * autoriza ninguém sozinho.
 */
@Injectable()
export class DevicesService {
  /** Um celular conectou ou caiu. */
  readonly presenceChanged = new Subject<void>();
  private readonly connections = new Presence();

  constructor(private readonly store: LinkStore) {}

  authenticate(token: string): AuthorizedDevice | undefined {
    const tokenHash = hashSecret(token);
    return this.store.state?.devices.find(
      (device) => device.tokenHash === tokenHash,
    );
  }

  /** O celular que entrou antes ainda pode? Ele pode ter sido removido da conta. */
  isAuthorized({ id, tokenHash }: AuthorizedDevice): boolean {
    return Boolean(
      this.store.state?.devices.some(
        (device) => device.id === id && device.tokenHash === tokenHash,
      ),
    );
  }

  connected(id: string): void {
    this.connections.add(id);
    this.presenceChanged.next();
  }

  disconnected(id: string): void {
    this.connections.remove(id);
    this.presenceChanged.next();
  }

  connectedIds(): string[] {
    return this.connections.ids();
  }
}
