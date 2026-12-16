import { type OnGatewayInit, WebSocketGateway } from '@nestjs/websockets';
import { refusal } from '@tapdeck/server-common';
import { EVENTS, type LayoutChanged, NAMESPACES } from '@tapdeck/shared';
import type { Namespace, Socket } from 'socket.io';
import { ActivityService } from '../activity/activity.service';
import { AuthService } from '../auth/auth.service';
import { readSessionCookie } from '../auth/session-cookie';
import { DevicesService } from '../devices/devices.service';
import { LayoutService } from '../layout/layout.service';

/** Avisos para a central web. Só envia: mudanças entram pela API. */
@WebSocketGateway({ namespace: NAMESPACES.admin })
export class AdminGateway implements OnGatewayInit {
  constructor(
    private readonly auth: AuthService,
    private readonly layout: LayoutService,
    private readonly devices: DevicesService,
    private readonly activity: ActivityService,
  ) {}

  afterInit(namespace: Namespace): void {
    const isAllowed = (socket: Socket) =>
      this.auth.isValidSession(
        readSessionCookie(socket.handshake.headers.cookie),
      );
    namespace.use((socket, next) =>
      isAllowed(socket) ? next() : next(refusal('UNAUTHORIZED')),
    );
    this.auth.sessionsEnded.subscribe(() => {
      for (const socket of namespace.sockets.values()) {
        if (!isAllowed(socket)) socket.disconnect(true);
      }
    });

    this.layout.changed.subscribe((revision) => {
      const change: LayoutChanged = { revision };
      namespace.emit(EVENTS.layoutChanged, change);
    });
    this.devices.presence.subscribe((presence) =>
      namespace.emit(EVENTS.devicePresence, presence),
    );
    this.activity.added.subscribe((entry) =>
      namespace.emit(EVENTS.activityNew, entry),
    );
  }
}
