import { type OnGatewayInit, WebSocketGateway } from '@nestjs/websockets';
import { refusal } from '@tapdeck/server-common';
import {
  type DevicePresence,
  EVENTS,
  type LayoutChanged,
  NAMESPACES,
  type PcPresence,
} from '@tapdeck/shared';
import { merge } from 'rxjs';
import type { Namespace, Socket } from 'socket.io';
import { readAccessCookie } from '../accounts/session-cookies';
import { SessionsService } from '../accounts/sessions.service';
import { ActivityService } from '../activity/activity.service';
import { DevicesService } from '../devices/devices.service';
import { LayoutService } from '../layout/layout.service';
import { PcsService } from '../pcs/pcs.service';

/**
 * Avisos para o navegador. Só envia: mudanças entram pela API. Cada conta tem a própria sala, e
 * nenhum aviso sai para todas.
 */
@WebSocketGateway({ namespace: NAMESPACES.web })
export class WebGateway implements OnGatewayInit {
  constructor(
    private readonly sessions: SessionsService,
    private readonly layout: LayoutService,
    private readonly devices: DevicesService,
    private readonly pcs: PcsService,
    private readonly activity: ActivityService,
  ) {}

  afterInit(namespace: Namespace): void {
    namespace.use((socket, next) => {
      void this.enter(socket).then((entered) =>
        next(entered ? undefined : refusal('UNAUTHORIZED')),
      );
    });
    this.sessions.ended.subscribe(({ sessionIds }) =>
      namespace.in(sessionIds).disconnectSockets(true),
    );

    this.layout.changed.subscribe(({ userId, revision }) =>
      namespace
        .to(userId)
        .emit(EVENTS.layoutChanged, { revision } satisfies LayoutChanged),
    );
    this.devices.presence.subscribe(({ userId, ...presence }) =>
      namespace
        .to(userId)
        .emit(EVENTS.devicePresence, presence satisfies DevicePresence),
    );
    this.pcs.presence.subscribe(({ userId, ...presence }) =>
      namespace
        .to(userId)
        .emit(EVENTS.pcPresence, presence satisfies PcPresence),
    );
    merge(
      this.devices.changed,
      this.pcs.changed,
      this.pcs.unlinked,
    ).subscribe(({ userId }) => namespace.to(userId).emit(EVENTS.syncChanged));
    this.activity.added.subscribe(({ userId, entry }) =>
      namespace.to(userId).emit(EVENTS.activityNew, entry),
    );
  }

  /** Confere o cookie e põe a conexão nas salas da conta e da sessão. */
  private async enter(socket: Socket): Promise<boolean> {
    const token = readAccessCookie(socket.handshake.headers.cookie);
    const session = token && (await this.sessions.authenticate(token));
    if (!session || session.kind !== 'web') return false;
    await socket.join([session.userId, session.sessionId]);
    return true;
  }
}
