import { EVENTS } from '@tapdeck/shared';
import { rmSync } from 'node:fs';
import {
  CODE,
  type FakeCloud,
  PC_TOKEN,
  startFakeCloud,
  STATE,
} from './fake-cloud';
import { createTempDir } from './temp-database';
import { outcomeOf, startServer, type TestServer, until } from './test-server';

// A conversa com a nuvem: vincular, copiar o deck, ficar sem internet e ser desvinculado.

const UNREACHABLE = 'http://127.0.0.1:1';

let dataDir: string;
let cloud: FakeCloud;
let server: TestServer | undefined;

beforeEach(async () => {
  dataDir = createTempDir();
  cloud = await startFakeCloud();
});
afterEach(async () => {
  await server?.stop();
  server = undefined;
  await cloud.stop();
  rmSync(dataDir, { recursive: true, force: true });
});

const start = async (origin = cloud.origin) => {
  server = await startServer(dataDir, origin);
  server.links.start();
  return server;
};
/** Vincula, fecha o programa e devolve o que ficou salvo na pasta. */
const linkAndClose = async () => {
  cloud.approved = true;
  const first = await start();
  await until(() => first.store.state !== null);
  await first.stop();
  server = undefined;
};

describe('linking', () => {
  it('shows a code, opens the web and waits for the approval', async () => {
    const pc = await start();
    await until(() => cloud.requests.length > 3);

    const url = `${cloud.origin}/vincular#codigo=${CODE}`;
    expect(pc.progress).toEqual([{ step: 'code', code: CODE, url }]);
    expect(pc.adapter.calls).toEqual([['openUrl', url]]);
    expect(pc.store.token).toBeNull();

    cloud.approved = true;
    await until(() => pc.store.state !== null);

    expect(pc.steps()).toEqual(['code', 'linked', 'online']);
    expect(pc.store.token).toBe(PC_TOKEN);
    expect(pc.store.state).toEqual(STATE);
    await until(() => cloud.statuses.length > 0);
    expect(cloud.statuses[0]).toMatchObject({
      host: '192.168.0.9',
      port: 3737,
    });
  });

  it('keeps trying while the cloud wakes up', async () => {
    cloud.failures = ['html', 'RATE_LIMITED'];
    cloud.approved = true;

    const pc = await start();
    await until(() => pc.store.state !== null);

    expect(pc.steps()).toEqual([
      'waiting',
      'waiting',
      'code',
      'linked',
      'online',
    ]);
  });

  it.each([
    ['PAIRING_EXPIRED', 'expired'],
    ['CONFLICT', 'too-many-pcs'],
  ] as const)('stops on %s and starts again on request', async (code, step) => {
    const pc = await start();
    await until(() => pc.steps().length === 1);
    cloud.failures = [code];
    await until(() => pc.steps().includes(step));

    cloud.approved = true;
    await pc.links.link();

    expect(pc.store.token).toBe(PC_TOKEN);
  });

  it('asks for only one code at a time, and for none once linked', async () => {
    const pc = await start();
    await Promise.all([pc.links.link(), pc.links.link()]);
    cloud.approved = true;
    await until(() => pc.store.state !== null);
    await pc.links.link();

    expect(cloud.requests.filter((path) => path === '/pcs/link')).toHaveLength(
      1,
    );
  });
});

describe('a linked PC', () => {
  it('works with the last copy while the cloud is away', async () => {
    await linkAndClose();
    cloud.linked = true;
    await cloud.stop();

    const pc = await start();
    const phone = pc.connectPhone();
    expect(await outcomeOf(phone)).toBe('connected');
    const ack: unknown = await phone
      .timeout(2000)
      .emitWithAck(EVENTS.buttonPress, {
        requestId: 'request-1',
        buttonId: 'main-10',
      });

    expect(ack).toMatchObject({ ok: true });
    expect(pc.adapter.calls).toEqual([['mediaKey', 'volume_up']]);
    expect(pc.steps()).toEqual(['offline']);

    // A nuvem volta: o toque que faltava contar chega sozinho.
    const { port } = new URL(cloud.origin);
    cloud = await startFakeCloud(Number(port));
    await until(() => cloud.activity.length === 1 && cloud.isPcOnline());
    await until(() => pc.steps().length === 2);
    expect(pc.steps()).toEqual(['offline', 'online']);
  });

  it('does not send its token to another address', async () => {
    await linkAndClose();

    const pc = await start(UNREACHABLE);

    expect(pc.store.token).toBeNull();
    expect(pc.store.state).toBeNull();
  });

  it('ignores everything the cloud sends besides the notice', async () => {
    await linkAndClose();
    const pc = await start();
    await until(cloud.isPcOnline);
    const before = pc.store.state;

    const action = { type: 'media', command: 'volume_up' };
    for (const event of [EVENTS.buttonPress, 'run', 'action', 'pc:run']) {
      cloud.emit(event, {
        requestId: 'request-1',
        buttonId: 'main-10',
        action,
      });
    }
    cloud.emit(EVENTS.syncChanged, { layout: { revision: 99, pages: [] } });
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(pc.adapter.calls).toEqual([]);
    expect(pc.store.state).toEqual(before);
  });

  it('refuses a deck with an action outside the catalog and keeps the last one', async () => {
    await linkAndClose();
    const pc = await start();
    await until(cloud.isPcOnline);
    const [page] = STATE.layout.pages;
    const [button] = page!.buttons;
    const evil = (action: object) => ({
      ...STATE,
      layout: {
        revision: 50,
        pages: [{ ...page, buttons: [{ ...button, action }] }],
      },
    });

    cloud.state = evil({ type: 'run_command', command: 'calc' });
    cloud.emit(EVENTS.syncChanged);
    await until(() => pc.steps().includes('outdated'));

    expect(pc.store.state).toEqual(STATE);
    expect(await outcomeOf(pc.connectPhone())).toBe('connected');
  });

  it('erases the copy when the account unlinks it', async () => {
    cloud.approved = true;
    const pc = await start();
    await until(cloud.isPcOnline);
    const phone = pc.connectPhone();
    await outcomeOf(phone);

    cloud.approved = false;
    cloud.unlink();
    await until(() => pc.store.token === null);

    expect(pc.store.state).toBeNull();
    expect(pc.steps().at(-1)).toBe('unlinked');
    await until(() => phone.disconnected);
    expect(await outcomeOf(pc.connectPhone())).toBe('UNAUTHORIZED');
    // Sem pedir: não abre o navegador de novo sozinho.
    expect(cloud.requests.filter((path) => path === '/pcs/link')).toHaveLength(
      1,
    );
  });

  it('finds out when it opens that it was unlinked', async () => {
    await linkAndClose();
    cloud.linked = false;

    const pc = await start();
    await until(() => pc.steps().includes('unlinked'));

    expect(pc.store.state).toBeNull();
    expect(pc.adapter.calls).toEqual([]);
  });

  it('keeps the copy when the cloud fails in any other way', async () => {
    await linkAndClose();
    const pc = await start();
    await until(() => cloud.isPcOnline());

    cloud.failures = ['INTERNAL_ERROR', 'html', 'NOT_FOUND', 'RATE_LIMITED'];
    cloud.change({ pcName: 'Sala' });
    await until(() => pc.store.state?.pcName === 'Sala');

    expect(cloud.failures).toEqual([]);
    expect(pc.store.token).toBe(PC_TOKEN);
    expect(pc.steps()).toEqual(['online']);
  });
});
