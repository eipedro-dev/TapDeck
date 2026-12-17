import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { NAMESPACES, PROTOCOL_VERSION } from '@tapdeck/shared';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import { AppModule } from '../src/app.module';
import {
  CloudLinkService,
  type LinkProgress,
} from '../src/cloud-link/cloud-link.service';
import { CLOUD_DELAYS, type CloudDelays } from '../src/cloud-link/delays';
import { configureApp } from '../src/configure-app';
import { LinkStore } from '../src/database/link-store';
import type { FakePlatformAdapter } from '../src/platform/fake-platform-adapter';
import { PLATFORM_ADAPTER } from '../src/platform/platform-adapter';
import { PHONE_TOKEN } from './fake-cloud';

const FAST: CloudDelays = {
  pollMs: 10,
  retryMs: 20,
  reconnectMs: 10,
  activityMs: 10,
  addressMs: 1_000,
};

export type TestServer = Awaited<ReturnType<typeof startServer>>;

/** O programa inteiro, com HTTP, Socket.IO e SQLite de verdade e o Windows simulado. */
export async function startServer(dataDir: string, cloudOrigin: string) {
  const module = await Test.createTestingModule({
    imports: [
      AppModule.forRoot({
        port: 3737,
        dataDir,
        adapter: 'fake',
        host: '192.168.0.9',
        cloudOrigin,
      }),
    ],
  })
    .overrideProvider(CLOUD_DELAYS)
    .useValue(FAST)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  const url = `http://127.0.0.1:${port}`;
  const sockets: Socket[] = [];
  const links = app.get(CloudLinkService, { strict: false });
  const progress: LinkProgress[] = [];
  links.progress.subscribe((step) => progress.push(step));

  return {
    url,
    links,
    store: app.get(LinkStore, { strict: false }),
    /** O que a janela do programa mostraria, em ordem. */
    progress,
    steps: () => progress.map(({ step }) => step),
    adapter: app.get<FakePlatformAdapter>(PLATFORM_ADAPTER, { strict: false }),
    connectPhone: (
      auth: object = { token: PHONE_TOKEN, protocolVersion: PROTOCOL_VERSION },
    ): Socket => {
      const socket = io(`${url}${NAMESPACES.device}`, {
        auth,
        transports: ['websocket'],
        reconnection: false,
        forceNew: true,
      });
      sockets.push(socket);
      return socket;
    },
    stop: async () => {
      for (const socket of sockets.splice(0)) socket.disconnect();
      await app.close();
    },
  };
}

export const nextEvent = (socket: Socket, event: string) =>
  new Promise<unknown>((resolve) => socket.once(event, resolve));

/** `connected`, ou o código com que o programa recusou a conexão. */
export const outcomeOf = (socket: Socket) =>
  new Promise<string | undefined>((resolve) => {
    socket.on('connect', () => resolve('connected'));
    socket.on('connect_error', (error) =>
      resolve((error as Error & { data?: { code: string } }).data?.code),
    );
  });

/** Espera uma condição, sem depender de quanto tempo ela leva. */
export async function until(condition: () => boolean): Promise<void> {
  const deadline = Date.now() + 4_000;
  while (!condition()) {
    if (Date.now() > deadline)
      throw new Error(`Never: ${condition.toString()}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}
