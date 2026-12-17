import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
} from '@nestjs/common';
import {
  EVENTS,
  NAMESPACES,
  PC_PROTOCOL_VERSION,
  type PcConnectedDevices,
  type PcStatus,
} from '@tapdeck/shared';
import { Subject } from 'rxjs';
import { io, type Socket } from 'socket.io-client';
import { lanAddresses } from '../common/lan-address';
import { APP_CONFIG, APP_VERSION, type AppConfig } from '../config/config';
import { LinkStore } from '../database/link-store';
import { DevicesService } from '../devices/devices.service';
import { ActivitySender } from './activity-sender';
import {
  CloudClient,
  type CloudErrorCode,
  cloudErrorCode,
} from './cloud-client';
import { CLOUD_DELAYS, type CloudDelays } from './delays';

/** `unlinked`: a conta tirou este PC. `outdated`: a nuvem não conversa mais com esta versão. */
export type ConnectionState = 'online' | 'offline' | 'unlinked' | 'outdated';

const MAX_RECONNECT_MS = 30_000;

/**
 * A conexão de saída com a nuvem. Dela o PC só escuta `sync:changed`, sem dados: qualquer outro
 * evento é ignorado, e não existe um que execute algo. Avisado, ele mesmo busca a cópia nova.
 */
@Injectable()
export class CloudConnection implements OnApplicationShutdown {
  readonly stateChanged = new Subject<ConnectionState>();
  private readonly logger = new Logger(CloudConnection.name);
  private state?: ConnectionState;
  private socket?: Socket;
  private announcedHost?: string | null;
  private addressCheck?: NodeJS.Timeout;
  private retry?: NodeJS.Timeout;
  private syncing = false;
  private syncAgain = false;

  constructor(
    private readonly client: CloudClient,
    private readonly store: LinkStore,
    private readonly devices: DevicesService,
    private readonly sender: ActivitySender,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(CLOUD_DELAYS) private readonly delays: CloudDelays,
  ) {
    devices.presenceChanged.subscribe(() => this.announceDevices());
  }

  open(): void {
    const { token } = this.store;
    if (!token) return;
    this.close();
    const socket = io(`${this.config.cloudOrigin}${NAMESPACES.pc}`, {
      auth: { token, protocolVersion: PC_PROTOCOL_VERSION },
      transports: ['websocket'],
      forceNew: true,
      reconnectionDelayMax: MAX_RECONNECT_MS,
    });
    this.socket = socket;

    socket.on('connect', () => {
      this.report('online');
      this.announceAddress();
      this.announceDevices();
      void this.sync();
      void this.sender.flush();
    });
    socket.on(EVENTS.syncChanged, () => void this.sync());
    socket.on('connect_error', (error: Error & { data?: { code?: string } }) =>
      // Sem rede, o Socket.IO insiste sozinho. Recusado pela nuvem, não.
      socket.active
        ? this.report('offline')
        : this.failed((error.data?.code ?? 'OFFLINE') as CloudErrorCode),
    );
    socket.on('disconnect', () => {
      // Encerrado pela nuvem: ela reiniciou ou tirou este PC. A nova tentativa diz qual dos dois.
      if (!socket.active) this.reconnectIn(this.delays.reconnectMs);
    });
    this.addressCheck = setInterval(() => {
      if (this.address() !== this.announcedHost) this.announceAddress();
    }, this.delays.addressMs);
  }

  close(): void {
    clearInterval(this.addressCheck);
    clearTimeout(this.retry);
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
    this.socket = undefined;
  }

  onApplicationShutdown(): void {
    this.close();
  }

  /** Busca a cópia nova. Avisos que chegam no meio viram uma busca só, depois. */
  private async sync(): Promise<void> {
    this.syncAgain = true;
    if (this.syncing) return;
    this.syncing = true;
    while (this.syncAgain) {
      this.syncAgain = false;
      await this.copyState();
    }
    this.syncing = false;
  }

  private async copyState(): Promise<void> {
    const { token } = this.store;
    if (!token) return;
    // Com o vínculo trocado no meio do caminho, a resposta já não é deste.
    const isCurrent = () =>
      this.store.token === token && this.socket !== undefined;
    try {
      const state = await this.client.getState(token);
      if (isCurrent()) this.store.saveState(state);
    } catch (error) {
      if (isCurrent()) this.failed(cloudErrorCode(error));
    }
  }

  private failed(code: CloudErrorCode): void {
    switch (code) {
      case 'UNAUTHORIZED':
        // Só a própria nuvem, dizendo que não conhece este PC, apaga a cópia. Uma queda, não.
        this.close();
        this.store.clear();
        return this.report('unlinked');
      case 'PROTOCOL_MISMATCH':
      case 'UNKNOWN_ANSWER':
        // Segue com a última cópia. Tentar de novo não adianta sem atualizar o programa.
        this.close();
        return this.report('outdated');
      default:
        this.logger.warn(`A nuvem não atendeu: ${code}`);
        if (!this.socket?.connected) this.report('offline');
        this.reconnectIn(this.delays.retryMs);
    }
  }

  private reconnectIn(delayMs: number): void {
    clearTimeout(this.retry);
    this.retry = setTimeout(() => {
      if (this.socket?.connected) void this.sync();
      else this.socket?.connect();
    }, delayMs);
  }

  private report(state: ConnectionState): void {
    if (state === this.state) return;
    this.state = state;
    this.stateChanged.next(state);
  }

  private address(): string | null {
    return this.config.host ?? lanAddresses()[0] ?? null;
  }

  private announceAddress(): void {
    const host = this.address();
    const status: PcStatus = {
      host,
      port: this.config.port,
      version: APP_VERSION,
    };
    if (!this.socket?.connected) return;
    this.socket.emit(EVENTS.pcStatus, status);
    this.announcedHost = host;
  }

  private announceDevices(): void {
    const connected: PcConnectedDevices = {
      deviceIds: this.devices.connectedIds(),
    };
    if (this.socket?.connected) this.socket.emit(EVENTS.pcDevices, connected);
  }
}
