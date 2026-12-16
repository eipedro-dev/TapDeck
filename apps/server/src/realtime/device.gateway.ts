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
import { refusal } from '@tapdeck/server-common';
import {
  type ButtonPressResult,
  EVENTS,
  HandshakeAuth,
  isProtocolCompatible,
  type LayoutChanged,
  NAMESPACES,
  PROTOCOL_VERSION,
  type ServerHello,
} from '@tapdeck/shared';
import type { DefaultEventsMap, Namespace, Socket } from 'socket.io';
import { serverName } from '../config/config';
import type { StoredDevice } from '../devices/device.repository';
import { DevicesService } from '../devices/devices.service';
import { LayoutService } from '../layout/layout.service';
import { ButtonPressService } from './button-press.service';

type DeviceSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  { device: StoredDevice }
>;

@WebSocketGateway({ namespace: NAMESPACES.device })
export class DeviceGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(DeviceGateway.name);

  constructor(
    private readonly devices: DevicesService,
    private readonly layout: LayoutService,
    private readonly presses: ButtonPressService,
  ) {}

  /** Recusa antes de conectar: sem token válido, nenhum evento chega a ser ouvido. */
  afterInit(namespace: Namespace): void {
    namespace.use((socket: DeviceSocket, next) => {
      const auth = HandshakeAuth.safeParse(socket.handshake.auth);
      if (!auth.success) return next(refusal('UNAUTHORIZED'));
      if (!isProtocolCompatible(auth.data.protocolVersion)) {
        return next(refusal('PROTOCOL_MISMATCH'));
      }
      const device = this.devices.authenticate(auth.data.token);
      if (!device) return next(refusal('UNAUTHORIZED'));
      socket.data.device = device;
      next();
    });
    this.layout.changed.subscribe((revision) => {
      const change: LayoutChanged = { revision };
      namespace.emit(EVENTS.layoutChanged, change);
    });
    this.devices.revoked.subscribe((id) =>
      namespace.in(id).disconnectSockets(true),
    );
  }

  handleConnection(socket: DeviceSocket): void {
    const { id, name } = socket.data.device;
    // Uma sala por aparelho: é por ela que a revogação encontra a conexão.
    void socket.join(id);
    this.devices.connected(id);
    const hello: ServerHello = {
      serverName: serverName(),
      protocolVersion: PROTOCOL_VERSION,
      revision: this.layout.getRevision(),
    };
    socket.emit(EVENTS.serverHello, hello);
    this.logger.log(`Conectado: ${name}`);
  }

  handleDisconnect(socket: DeviceSocket): void {
    const { id, name } = socket.data.device;
    this.devices.disconnected(id);
    this.logger.log(`Desconectado: ${name}`);
  }

  /** O valor devolvido é o ack que o aparelho recebe. */
  @SubscribeMessage(EVENTS.buttonPress)
  press(
    @ConnectedSocket() socket: DeviceSocket,
    @MessageBody() payload: unknown,
  ): Promise<ButtonPressResult> {
    return this.presses.press(socket.data.device.id, payload);
  }
}
