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
import {
  type ButtonPressResult,
  type ErrorCode,
  EVENTS,
  HandshakeAuth,
  isProtocolCompatible,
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

const refusal = (code: ErrorCode) =>
  Object.assign(new Error(code), { data: { code } });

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
  }

  handleConnection(socket: DeviceSocket): void {
    const hello: ServerHello = {
      serverName: serverName(),
      protocolVersion: PROTOCOL_VERSION,
      revision: this.layout.getLayout().revision,
    };
    socket.emit(EVENTS.serverHello, hello);
    this.logger.log(`Conectado: ${socket.data.device.name}`);
  }

  handleDisconnect(socket: DeviceSocket): void {
    this.logger.log(`Desconectado: ${socket.data.device.name}`);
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
