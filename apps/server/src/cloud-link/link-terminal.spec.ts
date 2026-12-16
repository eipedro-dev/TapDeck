import { Subject } from 'rxjs';
import { PassThrough } from 'node:stream';
import { STATE } from '../../test/fake-cloud';
import { testConfig } from '../../test/temp-database';
import type { LinkStore } from '../database/link-store';
import type { CloudLinkService, LinkProgress } from './cloud-link.service';
import { LinkTerminal } from './link-terminal';

const open = (accountName = STATE.accountName) => {
  const progress = new Subject<LinkProgress>();
  const links = { progress, start: jest.fn(), link: jest.fn() };
  const input = new PassThrough();
  const printed: string[] = [];
  new LinkTerminal(
    links as unknown as CloudLinkService,
    { state: { ...STATE, accountName } } as LinkStore,
    testConfig({ cloudOrigin: 'https://tapdeck.example' }),
  ).start(input, (text) => printed.push(text));
  printed.length = 0;
  return { input, links, printed, progress };
};

it('shows the code and where to use it', () => {
  const { links, printed, progress } = open();
  const url = 'https://tapdeck.example/vincular#codigo=ABCD-2345';

  progress.next({ step: 'code', code: 'ABCD-2345', url });

  expect(links.start).toHaveBeenCalled();
  expect(printed.join()).toContain('    ABCD-2345\n');
  expect(printed.join()).toContain(url);
});

it.each([
  [{ step: 'linked', accountName: 'Ana' }, 'da conta de Ana'],
  [{ step: 'online' }, 'Conectado à conta de Ana'],
  [{ step: 'offline' }, 'último Deck salvo'],
  [{ step: 'waiting' }, 'Tentando de novo'],
  [{ step: 'expired' }, 'Aperte Enter'],
  [{ step: 'too-many-pcs' }, 'PCs demais'],
  [{ step: 'unlinked' }, 'desvinculado'],
  [{ step: 'outdated' }, 'https://tapdeck.example/baixar'],
] as [LinkProgress, string][])('explains %j', (step, text) => {
  const { printed, progress } = open();
  progress.next(step);
  progress.next(step);
  expect(printed).toHaveLength(1);
  expect(printed[0]).toContain(text);
});

it('asks for a new code with Enter', () => {
  const { input, links } = open();
  input.emit('data', '\n');
  expect(links.link).toHaveBeenCalledTimes(1);
});

it('does not let a name control the window', () => {
  const { printed, progress } = open('Ana\u001b[2J\u0007');
  progress.next({ step: 'online' });
  expect(printed[0]).toContain('conta de Ana[2J.');
});
