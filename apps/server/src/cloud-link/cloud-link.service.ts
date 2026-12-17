import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { loggable } from '@tapdeck/server-common';
import {
  buildCloudLink,
  PC_LINK_TTL_MS,
  type PcLinkResult,
  type StartedPcLink,
} from '@tapdeck/shared';
import { Subject } from 'rxjs';
import { setTimeout as sleep } from 'node:timers/promises';
import { ActionDispatcher } from '../actions/action-dispatcher';
import { APP_CONFIG, type AppConfig, computerName } from '../config/config';
import { LinkStore } from '../database/link-store';
import { CloudClient, cloudErrorCode } from './cloud-client';
import { CloudConnection, type ConnectionState } from './cloud-connection';
import { CLOUD_DELAYS, type CloudDelays } from './delays';

export type LinkProgress =
  | { step: 'code'; code: string; url: string }
  | { step: 'linked'; accountName: string }
  /** A nuvem não respondeu ao pedido do código. Ele continua tentando. */
  | { step: 'waiting' }
  | { step: 'expired' }
  | { step: 'too-many-pcs' }
  | { step: ConnectionState };

/**
 * Liga este PC a uma conta sem pedir a senha aqui: mostra um código, abre a web e espera a pessoa
 * aprovar lá.
 */
@Injectable()
export class CloudLinkService implements OnApplicationShutdown {
  readonly progress = new Subject<LinkProgress>();
  private readonly logger = new Logger(CloudLinkService.name);
  private readonly stopped = new AbortController();
  private linking = false;

  constructor(
    private readonly client: CloudClient,
    private readonly connection: CloudConnection,
    private readonly store: LinkStore,
    private readonly dispatcher: ActionDispatcher,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(CLOUD_DELAYS) private readonly delays: CloudDelays,
  ) {
    connection.stateChanged.subscribe((step) => this.progress.next({ step }));
  }

  /** Vinculado, conecta. Novo, começa o vínculo. */
  start(): void {
    if (this.store.token) this.connection.open();
    else void this.link();
  }

  /** Pede um código novo. Não faz nada com o PC já vinculado ou com um código em andamento. */
  async link(): Promise<void> {
    if (this.linking || this.store.token) return;
    this.linking = true;
    try {
      await this.askForApproval();
    } catch (error) {
      if (!this.stopped.signal.aborted) this.logger.error(loggable(error));
    } finally {
      this.linking = false;
    }
  }

  onApplicationShutdown(): void {
    this.stopped.abort();
  }

  private async askForApproval(): Promise<void> {
    const { code, secret } = await this.requestCode();
    const url = buildCloudLink(this.config.cloudOrigin, 'pcLink', code);
    this.progress.next({ step: 'code', code, url });
    void this.dispatcher.dispatch({ type: 'open_url', url });

    // O relógio deste PC pode estar errado: o prazo é contado daqui, não pela hora da nuvem.
    const deadline = Date.now() + PC_LINK_TTL_MS;
    while (Date.now() < deadline) {
      await this.wait(this.delays.pollMs);
      const result = await this.claim(secret);
      if (result === 'expired' || result === 'too-many-pcs') {
        return this.progress.next({ step: result });
      }
      if (result.status === 'linked') {
        this.store.saveLink(result.token);
        this.progress.next({ step: 'linked', accountName: result.accountName });
        return this.connection.open();
      }
    }
    this.progress.next({ step: 'expired' });
  }

  private async requestCode(): Promise<StartedPcLink> {
    for (;;) {
      try {
        return await this.client.startLink(computerName());
      } catch (error) {
        this.progress.next({
          step:
            cloudErrorCode(error) === 'UNKNOWN_ANSWER' ? 'outdated' : 'waiting',
        });
        await this.wait(this.delays.retryMs);
      }
    }
  }

  private async claim(
    secret: string,
  ): Promise<PcLinkResult | 'expired' | 'too-many-pcs'> {
    try {
      return await this.client.claimLink(secret);
    } catch (error) {
      switch (cloudErrorCode(error)) {
        case 'PAIRING_EXPIRED':
          return 'expired';
        case 'CONFLICT':
          return 'too-many-pcs';
        default:
          // Uma queda no meio da espera não perde o código.
          return { status: 'pending' };
      }
    }
  }

  private wait(ms: number): Promise<void> {
    return sleep(ms, undefined, { signal: this.stopped.signal });
  }
}
