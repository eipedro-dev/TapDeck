import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PairingClaimResult, parsePairingUrl } from '@tapdeck/shared';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PairingService } from '../src/pairing/pairing.service';
import type { FakePlatformAdapter } from '../src/platform/fake-platform-adapter';
import { PLATFORM_ADAPTER } from '../src/platform/platform-adapter';

export const PIN = '246810';

export type TestServer = Awaited<ReturnType<typeof startServer>>;

/** O servidor inteiro, com HTTP, Socket.IO e SQLite de verdade e o Windows simulado. */
export async function startServer(dataDir: string, webDir?: string) {
  const module = await Test.createTestingModule({
    imports: [
      AppModule.forRoot({
        port: 3737,
        dataDir,
        adapter: 'fake',
        host: '192.168.0.9',
        webDir,
      }),
    ],
  }).compile();
  const app = module.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  const url = `http://127.0.0.1:${port}`;
  const sockets: Socket[] = [];

  const post = async (path: string, body?: object) => {
    const response = await request(url).post(`/api${path}`).send(body);
    return response.headers['set-cookie']?.[0]?.split(';')[0] ?? '';
  };

  return {
    url,
    adapter: app.get<FakePlatformAdapter>(PLATFORM_ADAPTER, { strict: false }),
    /** Define o PIN (ou entra, se já existir) e devolve o cookie da sessão. */
    signIn: async () =>
      (await post('/setup/pin', { pin: PIN })) ||
      (await post('/auth/login', { pin: PIN })),
    pair: async (deviceName = 'A10') => {
      const { qrPayload } = app
        .get(PairingService, { strict: false })
        .createSession();
      const { body } = await request(url)
        .post('/api/pairing/claim')
        .send({ code: parsePairingUrl(qrPayload)?.code, deviceName })
        .expect(200);
      return PairingClaimResult.parse(body);
    },
    connect: (namespace: string, options: object): Socket => {
      const socket = io(`${url}${namespace}`, {
        ...options,
        transports: ['websocket'],
        reconnection: false,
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

/** `connected`, ou o código com que o servidor recusou a conexão. */
export const outcomeOf = (socket: Socket) =>
  new Promise<string | undefined>((resolve) => {
    socket.on('connect', () => resolve('connected'));
    socket.on('connect_error', (error) =>
      resolve((error as Error & { data?: { code: string } }).data?.code),
    );
  });
