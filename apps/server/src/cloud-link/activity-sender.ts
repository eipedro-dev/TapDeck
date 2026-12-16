import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { ActivityOutbox } from '../activity/activity-outbox';
import { LinkStore } from '../database/link-store';
import { CloudClient, cloudErrorCode } from './cloud-client';
import { CLOUD_DELAYS, type CloudDelays } from './delays';

/** Conta os toques para a nuvem, em lotes. O que falhar continua na fila. */
@Injectable()
export class ActivitySender implements OnApplicationShutdown {
  private readonly logger = new Logger(ActivitySender.name);
  private timer?: NodeJS.Timeout;
  private sending = false;
  private stopped = false;

  constructor(
    private readonly outbox: ActivityOutbox,
    private readonly store: LinkStore,
    private readonly client: CloudClient,
    @Inject(CLOUD_DELAYS) private readonly delays: CloudDelays,
  ) {
    outbox.added.subscribe(() => this.schedule(delays.activityMs));
  }

  onApplicationShutdown(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  async flush(): Promise<void> {
    if (this.sending) return;
    this.sending = true;
    try {
      while (!this.stopped && (await this.sendBatch()));
    } catch {
      this.schedule(this.delays.retryMs);
    } finally {
      this.sending = false;
    }
  }

  /** Devolve se ainda pode haver mais para enviar. */
  private async sendBatch(): Promise<boolean> {
    const { token } = this.store;
    const batch = this.outbox.next();
    const last = batch.at(-1);
    if (!token || !last) return false;
    try {
      await this.client.sendActivity(
        token,
        batch.map(({ entry }) => entry),
      );
    } catch (error) {
      // Um lote que a nuvem nunca vai aceitar travaria a fila para sempre.
      if (cloudErrorCode(error) !== 'VALIDATION_ERROR') throw error;
      this.logger.warn('A nuvem recusou um lote de atividade');
    }
    if (!this.stopped) this.outbox.remove(last.seq);
    return true;
  }

  private schedule(delayMs: number): void {
    if (this.stopped) return;
    this.timer ??= setTimeout(() => {
      this.timer = undefined;
      void this.flush();
    }, delayMs);
  }
}
