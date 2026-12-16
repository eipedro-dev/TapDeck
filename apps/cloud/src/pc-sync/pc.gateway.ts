import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { loggable, RateLimiter, refusal } from '@tapdeck/server-common';
import {
  EVENTS,
  HandshakeAuth,
  NAMESPACES,
  PC_PROTOCOL_VERSION,
  PcConnectedDevices,
  PcStatus,
} from '@tapdeck/shared';
import { merge } from 'rxjs';
import type { Namespace } from 'socket.io';
import { SessionsService } from '../accounts/sessions.service';
import { Access } from '../common/access';
import { DevicesService } from '../devices/devices.service';
import { LayoutService } from '../layout/layout.service';
import type { PcSocket } from '../pcs/pc-socket';
import { PcsService } from '../pcs/pcs.service';

/**
 * A conexão de cada PC vinculado. A nuvem só avisa "há novidade" (`sync:changed`), sem dados: não
 * existe, nem deve existir, um evento que mande o PC executar algo.
 */
@WebSocketGateway({ namespace: NAMESPACES.pc })
@Access('pc')
export class PcGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(PcGateway.name);
  private readonly limiter = new RateLimiter(60, 10_000);

  constructor(
    private readonly pcs: PcsService,
    private readonly devices: DevicesService,
    private readonly layout: LayoutService,
    private readonly sessions: SessionsService,
  ) {}

  /** Recusa antes de conectar: sem token válido, nenhum evento chega a ser ouvido. */
  afterInit(namespace: Namespace): void {
    namespace.use((socket: PcSocket, next) => {
      const auth = HandshakeAuth.safeParse(socket.handshake.auth);
      if (!auth.success) return next(refusal('UNAUTHORIZED'));
      if (auth.data.protocolVersion !== PC_PROTOCOL_VERSION) {
        return next(refusal('PROTOCOL_MISMATCH'));
      }
      this.pcs.authenticate(auth.data.token).then(
        (pc) => {
          if (!pc) return next(refusal('UNAUTHORIZED'));
          socket.data.pc = pc;
          next();
        },
        (error: unknown) => {
          // Falha do banco não é PC desvinculado: com `UNAUTHORIZED`, ele apagaria a cópia.
          this.logger.error(loggable(error));
          next(refusal('INTERNAL_ERROR'));
        },
      );
    });

    merge(
      this.layout.changed,
      this.devices.changed,
      this.pcs.changed,
      // Celular que saiu da conta: o PC precisa parar de aceitá-lo.
      this.sessions.ended,
    ).subscribe(({ userId }) => {
      namespace.to(userId).emit(EVENTS.syncChanged);
    });
    this.pcs.unlinked.subscribe(({ pcId }) =>
      namespace.in(pcId).disconnectSockets(true),
    );
  }

  async handleConnection(socket: PcSocket): Promise<void> {
    const { pc } = socket.data;
    // Uma sala por conta, para os avisos, e uma por PC, para desvincular.
    await socket.join([pc.userId, pc.id]);
    await this.pcs
      .connected(pc)
      .catch((error) => this.logger.error(loggable(error)));
  }

  async handleDisconnect(socket: PcSocket): Promise<void> {
    const { pc } = socket.data;
    try {
      await this.pcs.disconnected(pc);
      if (!this.pcs.isOnline(pc.id)) {
        await this.devices.setConnected(pc.userId, pc.id, []);
      }
    } catch (error) {
      this.logger.error(loggable(error));
    }
  }

  @SubscribeMessage(EVENTS.pcStatus)
  async setStatus(
    @ConnectedSocket() { data: { pc } }: PcSocket,
    @MessageBody() payload: unknown,
  ): Promise<void> {
    const status = PcStatus.safeParse(payload);
    if (!status.success || !this.limiter.allow(pc.id)) return;
    await this.pcs.setStatus(pc, status.data);
  }

  @SubscribeMessage(EVENTS.pcDevices)
  async setDevices(
    @ConnectedSocket() { data: { pc } }: PcSocket,
    @MessageBody() payload: unknown,
  ): Promise<void> {
    const connected = PcConnectedDevices.safeParse(payload);
    if (!connected.success || !this.limiter.allow(pc.id)) return;
    const { deviceIds } = connected.data;
    await this.devices.setConnected(pc.userId, pc.id, deviceIds);
  }
}
