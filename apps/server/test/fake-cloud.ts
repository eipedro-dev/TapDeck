import { hashSecret } from '@tapdeck/server-common';
import {
  type AuthorizedDevice,
  DEFAULT_LAYOUT,
  type ErrorCode,
  EVENTS,
  HandshakeAuth,
  NAMESPACES,
  type PcActivity,
  PcActivityInput,
  PcConnectedDevices,
  type PcState,
  PcStatus,
} from '@tapdeck/shared';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';
import { Server } from 'socket.io';

export const PC_TOKEN = 'pc-token-'.padEnd(43, 'x');
export const PHONE_TOKEN = 'phone-token-'.padEnd(43, 'x');
export const CODE = 'ABCD-2345';

export const PHONE: AuthorizedDevice = {
  id: 'a10',
  name: 'Galaxy A10',
  tokenHash: hashSecret(PHONE_TOKEN),
};
export const STATE: PcState = {
  pcId: 'pc-1',
  pcName: 'PC da sala',
  accountName: 'Ana',
  layout: DEFAULT_LAYOUT,
  devices: [PHONE],
};

export type FakeCloud = Awaited<ReturnType<typeof startFakeCloud>>;

/**
 * O que a nuvem de verdade responde a um PC (`apps/cloud/src/pcs` e `pc-sync`), com os mesmos
 * contratos. Um PC já vinculado usa `PC_TOKEN`.
 */
export async function startFakeCloud(port = 0) {
  const cloud = {
    state: STATE as object,
    linked: true,
    approved: false,
    /** Próximas respostas da API, no lugar da certa. */
    failures: [] as (ErrorCode | 'html')[],
    requests: [] as string[],
    statuses: [] as PcStatus[],
    devices: [] as string[][],
    activity: [] as PcActivity[],
  };
  const fail = (status: number, code: ErrorCode) => ({
    status,
    body: { code, message: code },
  });
  const isKnown = (token: string | undefined) =>
    cloud.linked && token === PC_TOKEN;

  const answer = async (req: IncomingMessage) => {
    const path = req.url?.replace('/api', '') ?? '';
    cloud.requests.push(path);
    const body: unknown = JSON.parse((await text(req)) || 'null');
    const failure = cloud.failures.shift();
    if (failure && failure !== 'html') return fail(500, failure);
    if (failure) return { status: 502, body: '<html>' };

    const token = req.headers.authorization?.replace('Bearer ', '');
    switch (path) {
      case '/pcs/link': {
        const expiresAt = Date.now() + 600_000;
        const secret = 's'.repeat(43);
        return { status: 201, body: { code: CODE, secret, expiresAt } };
      }
      case '/pcs/link/claim':
        if (!cloud.approved) return { status: 200, body: pending };
        cloud.linked = true;
        return {
          status: 200,
          body: {
            status: 'linked',
            pcId: 'pc-1',
            token: PC_TOKEN,
            accountName: 'Ana',
          },
        };
      case '/pc/state':
        if (!isKnown(token)) return fail(401, 'UNAUTHORIZED');
        return { status: 200, body: cloud.state };
      case '/pc/activity':
        if (!isKnown(token)) return fail(401, 'UNAUTHORIZED');
        cloud.activity.push(...PcActivityInput.parse(body).entries);
        return { status: 204 };
      default:
        return fail(404, 'NOT_FOUND');
    }
  };

  const http = createServer((req, res) => {
    void answer(req).then(
      ({ status, body }: { status: number; body?: unknown }) => {
        res.writeHead(status);
        res.end(typeof body === 'string' ? body : body && JSON.stringify(body));
      },
    );
  });
  const io = new Server(http);
  const pcs = io.of(NAMESPACES.pc);
  pcs.use((socket, next) => {
    const auth = HandshakeAuth.safeParse(socket.handshake.auth);
    if (auth.success && isKnown(auth.data.token)) return next();
    const data = { code: 'UNAUTHORIZED' };
    next(Object.assign(new Error(), { data }));
  });
  pcs.on('connection', (socket) => {
    socket.on(EVENTS.pcStatus, (data) =>
      cloud.statuses.push(PcStatus.parse(data)),
    );
    socket.on(EVENTS.pcDevices, (data) =>
      cloud.devices.push(PcConnectedDevices.parse(data).deviceIds),
    );
  });
  await new Promise<void>((resolve) =>
    http.listen(port, '127.0.0.1', () => resolve()),
  );

  return Object.assign(cloud, {
    origin: `http://127.0.0.1:${(http.address() as AddressInfo).port}`,
    /** Manda um evento a todos os PCs conectados. */
    emit: (event: string, data?: object) => void pcs.emit(event, data),
    /** Muda os dados da conta e avisa o PC. */
    change(state: Partial<PcState>) {
      cloud.state = { ...cloud.state, ...state };
      pcs.emit(EVENTS.syncChanged);
    },
    unlink() {
      cloud.linked = false;
      pcs.disconnectSockets(true);
    },
    isPcOnline: () => pcs.sockets.size > 0,
    stop: () => io.close(),
  });
}

const pending = { status: 'pending' };
