import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  type Account,
  type CreatedInvite,
  type MobileSession,
  NAMESPACES,
  PC_PROTOCOL_VERSION,
  type PcLinkResult,
  readCloudLink,
  type StartedPcLink,
} from '@tapdeck/shared';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import type { AppConfig } from '../src/config/config';
import { configureApp } from '../src/configure-app';
import { type Mail, MAILER } from '../src/mail/mailer';
import { IN_MEMORY } from './temp-database';

export const ORIGIN = 'http://tapdeck.test';
export const SETUP_INVITE = 'setup-invite-for-tests';
export const PASSWORD = 'uma frase bem comprida';

export type TestCloud = Awaited<ReturnType<typeof startCloud>>;
/** Um navegador com a conta aberta: guarda os cookies e diz de onde vem, como um de verdade. */
export interface Browser {
  account: Account;
  agent: ReturnType<typeof request.agent>;
  cookies(): Promise<string>;
}

/** A nuvem inteira, com HTTP, Socket.IO e banco de verdade. Só o envio de e-mail é simulado. */
export async function startCloud(change: Partial<AppConfig> = {}) {
  const mails: Mail[] = [];
  const module = await Test.createTestingModule({
    imports: [
      AppModule.forRoot({
        production: false,
        port: 0,
        origin: ORIGIN,
        database: IN_MEMORY,
        jwtSecret: 'a-secret-used-only-in-the-tests!!',
        setupInvite: SETUP_INVITE,
        proxyHops: 1,
        ...change,
      }),
    ],
  })
    .overrideProvider(MAILER)
    .useValue({
      send: (mail: Mail) => {
        mails.push(mail);
        return Promise.resolve();
      },
    })
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  const url = `http://127.0.0.1:${port}`;
  const sockets: Socket[] = [];

  const openBrowser = () => request.agent(url).set('Origin', ORIGIN);
  const signUp = async (name: string, invite: string): Promise<Browser> => {
    const agent = openBrowser();
    let cookies = '';
    const { body, headers } = await agent
      .post('/api/auth/signup')
      .send({
        invite,
        name,
        email: `${name.toLowerCase()}@example.com`,
        password: PASSWORD,
      })
      .expect(201);
    cookies = cookiesOf(headers);
    return {
      account: body as Account,
      agent,
      cookies: () => Promise.resolve(cookies),
    };
  };
  let admin: Browser | undefined;

  return {
    app,
    url,
    mails,
    openBrowser,
    /** A primeira conta, do administrador. */
    admin: async () => (admin ??= await signUp('Ana', SETUP_INVITE)),
    /** Outra conta, que entra com um convite novo. */
    async member(name: string): Promise<Browser> {
      const { agent } = await this.admin();
      const { body } = await agent.post('/api/invites').expect(201);
      const hash = (body as CreatedInvite).url.split('#')[1] ?? '';
      return signUp(name, readCloudLink('invite', hash) ?? '');
    },
    /** Vincula um PC à conta, como o programa do PC faz. */
    async linkPc({ agent }: Browser, name = 'PC') {
      const started = await request(url)
        .post('/api/pcs/link')
        .send({ name })
        .expect(201);
      const { code, secret } = started.body as StartedPcLink;
      await agent.post('/api/pcs/link/approve').send({ code }).expect(204);
      const { body } = await request(url)
        .post('/api/pcs/link/claim')
        .send({ secret })
        .expect(200);
      const result = body as PcLinkResult;
      if (result.status !== 'linked') throw new Error('PC was not linked');
      return result;
    },
    /** Entra na conta pelo celular, com e-mail e senha. */
    async phone({ account }: Browser, deviceName = 'A10') {
      const { body } = await request(url)
        .post('/api/auth/mobile/login')
        .send({ email: account.email, password: PASSWORD, deviceName })
        .expect(200);
      return body as MobileSession;
    },
    connect(namespace: string, options: object): Socket {
      const socket = io(`${url}${namespace}`, {
        ...options,
        transports: ['websocket'],
        reconnection: false,
        forceNew: true,
      });
      sockets.push(socket);
      return socket;
    },
    connectPc(token: string, protocolVersion = PC_PROTOCOL_VERSION) {
      return this.connect(NAMESPACES.pc, { auth: { token, protocolVersion } });
    },
    async connectWeb(browser: Browser) {
      const cookie = await browser.cookies();
      return this.connect(NAMESPACES.web, {
        extraHeaders: { cookie, origin: ORIGIN },
      });
    },
    stop: async () => {
      for (const socket of sockets.splice(0)) socket.disconnect();
      await app.close();
    },
  };
}

/** Os cookies de uma resposta, no formato que o navegador envia de volta. */
export const cookiesOf = (headers: Record<string, unknown>) =>
  ((headers['set-cookie'] as string[] | undefined) ?? [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ');

export const nextEvent = (socket: Socket, event: string) =>
  new Promise<unknown>((resolve) => socket.once(event, resolve));

/** `connected`, ou o código com que a nuvem recusou a conexão. */
export const outcomeOf = (socket: Socket) =>
  new Promise<string | undefined>((resolve) => {
    if (socket.connected) return resolve('connected');
    socket.on('connect', () => resolve('connected'));
    socket.on('connect_error', (error) =>
      resolve((error as Error & { data?: { code: string } }).data?.code),
    );
  });

/** Tudo o que chega em uma conexão, para provar o que não chegou. */
export function listenToAll(socket: Socket): string[] {
  const events: string[] = [];
  socket.onAny((event: string) => events.push(event));
  return events;
}

export const pressed = (deviceId: string, id: string) => ({
  id,
  deviceId,
  buttonId: 'b1',
  buttonLabel: 'Volume +',
  actionType: 'media',
  ok: true,
  errorCode: null,
  durationMs: 4,
  at: Date.now(),
});
