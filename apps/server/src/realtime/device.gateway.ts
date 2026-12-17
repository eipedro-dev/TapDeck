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
  type AuthorizedDevice,
  type ButtonPressResult,
  EVENTS,
  HandshakeAuth,
  isProtocolCompatible,
  type LayoutChanged,
  NAMESPACES,
  PROTOCOL_VERSION,
  type ServerHello,
  type TogglesChanged,
} from '@tapdeck/shared';
import type { DefaultEventsMap, Namespace, Socket } from 'socket.io';
import { LinkStore } from '../database/link-store';
import { DevicesService } from '../devices/devices.service';
import { LayoutService } from '../layout/layout.service';
import { ButtonPressService, refuse } from './button-press.service';
import { TogglesService } from './toggles.service';

type DeviceSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  { device: AuthorizedDevice }
>;

@WebSocketGateway({ namespace: NAMESPACES.device })
export class DeviceGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(DeviceGateway.name);
  private revision = 0;

  constructor(
    private readonly store: LinkStore,
    private readonly devices: DevicesService,
    private readonly layout: LayoutService,
    private readonly presses: ButtonPressService,
    private readonly toggles: TogglesService,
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
    this.revision = this.layout.get().revision;
    this.store.changed.subscribe(() => this.applyCopy(namespace));
    this.toggles.changed.subscribe(() =>
      namespace.emit(EVENTS.togglesChanged, this.activeToggles()),
    );
  }

  handleConnection(socket: DeviceSocket): void {
    const { id, name } = socket.data.device;
    this.devices.connected(id);
    this.toggles.phoneConnected();
    const { state } = this.store;
    if (!state) return;
    const hello: ServerHello = {
      pcId: state.pcId,
      serverName: state.pcName,
      protocolVersion: PROTOCOL_VERSION,
      revision: state.layout.revision,
    };
    socket.emit(EVENTS.serverHello, hello);
    socket.emit(EVENTS.togglesChanged, this.activeToggles());
    this.logger.log(`Conectado: ${name}`);
  }

  handleDisconnect(socket: DeviceSocket): void {
    const { id, name } = socket.data.device;
    this.devices.disconnected(id);
    this.toggles.phoneDisconnected();
    this.logger.log(`Desconectado: ${name}`);
  }

  /** O valor devolvido é o ack que o aparelho recebe. */
  @SubscribeMessage(EVENTS.buttonPress)
  press(
    @ConnectedSocket() socket: DeviceSocket,
    @MessageBody() payload: unknown,
  ): Promise<ButtonPressResult> {
    const { device } = socket.data;
    // Conferido a cada toque: quem saiu da conta não aciona mais nada, nem com a conexão aberta.
    if (!this.devices.isAuthorized(device)) {
      socket.disconnect(true);
      return Promise.resolve(refuse('UNAUTHORIZED'));
    }
    return this.presses.press(device.id, payload);
  }

  private activeToggles(): TogglesChanged {
    return { active: this.toggles.list() };
  }

  /** A cópia mudou: cai quem não é mais da conta, e os outros sabem do deck novo. */
  private applyCopy(namespace: Namespace): void {
    for (const socket of namespace.sockets.values()) {
      const { device } = (socket as DeviceSocket).data;
      if (!this.devices.isAuthorized(device)) socket.disconnect(true);
    }
    const { revision } = this.layout.get();
    if (revision === this.revision) return;
    this.revision = revision;
    const change: LayoutChanged = { revision };
    namespace.emit(EVENTS.layoutChanged, change);
  }
}
