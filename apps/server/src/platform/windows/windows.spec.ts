import { KEY_NAMES } from '@tapdeck/shared';
import type { ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { text } from 'node:stream/consumers';
import {
  type AppLookup,
  findApp,
  listShortcuts,
  parseRegistryValue,
} from './find-app';
import { KeySession, SCRIPT } from './key-session';
import { virtualKey } from './virtual-keys';
import { WindowsPlatformAdapter } from './windows-platform-adapter';

// Nada aqui abre processo: o Windows de verdade só é testado à mão (RULES §9).

const setup = () => {
  const send = jest.fn(() => Promise.resolve());
  const launch = jest.fn(() => Promise.resolve());
  const find = jest.fn((value: string) => Promise.resolve(`C:\\${value}`));
  const isMuted = jest.fn(() => Promise.resolve(true));
  const keys = { start: jest.fn(), stop: jest.fn(), send, isMuted };
  return {
    adapter: new WindowsPlatformAdapter(keys, launch, find),
    keys,
    send,
    launch,
  };
};

describe('WindowsPlatformAdapter', () => {
  it('sends key codes for hotkeys and media', async () => {
    const { adapter, send } = setup();

    await adapter.pressKeys(['Ctrl', 'Shift', 'Esc']);
    await adapter.mediaKey('volume_up');

    expect(send.mock.calls).toEqual([[[0x11, 0x10, 0x1b]], [[0xaf]]]);
  });

  it('builds each command as a program plus a list of arguments', async () => {
    const { adapter, launch } = setup();

    await adapter.lock();
    await adapter.sleep();
    await adapter.openApp({ kind: 'path', value: 'chrome.exe' });
    await adapter.openApp({ kind: 'path', value: 'Steam.lnk' });
    await adapter.openApp({ kind: 'uwp', value: 'Calc!App' });
    await adapter.openApp({ kind: 'protocol', value: 'ms-settings:' });
    await adapter.openUrl('https://example.com/?a=1&b=2');

    expect(launch.mock.calls).toEqual([
      ['rundll32.exe', ['user32.dll,LockWorkStation']],
      ['rundll32.exe', ['powrprof.dll,SetSuspendState', '0,1,0']],
      ['C:\\chrome.exe', []],
      ['explorer.exe', ['C:\\Steam.lnk']],
      ['explorer.exe', ['shell:AppsFolder\\Calc!App']],
      ['explorer.exe', ['ms-settings:']],
      ['explorer.exe', ['https://example.com/?a=1&b=2']],
    ]);
  });

  it('asks the session whether the sound is muted', async () => {
    expect(await setup().adapter.isMuted()).toBe(true);
  });

  it('opens and closes the key session with the server', () => {
    const { adapter, keys } = setup();

    adapter.onModuleInit();
    adapter.onModuleDestroy();

    expect(keys.start).toHaveBeenCalled();
    expect(keys.stop).toHaveBeenCalled();
  });
});

describe('virtualKey', () => {
  it('maps every key of the contract to a different code', () => {
    const codes = KEY_NAMES.map(virtualKey);

    expect(new Set(codes).size).toBe(KEY_NAMES.length);
    expect(virtualKey('A')).toBe(0x41);
    expect(virtualKey('F24')).toBe(0x87);
  });
});

describe('findApp', () => {
  const lookup = (over: Partial<AppLookup> = {}): AppLookup => ({
    exists: () => Promise.resolve(true),
    registeredPath: () => Promise.resolve(undefined),
    startMenuShortcuts: () =>
      Promise.resolve(['C:\\Menu\\Steam Support.lnk', 'C:\\Menu\\Steam.lnk']),
    ...over,
  });

  it('uses a full path as it is, if the file exists', async () => {
    expect(await findApp('C:\\a\\b.exe', lookup())).toBe('C:\\a\\b.exe');
    await expect(
      findApp('C:\\a\\b.exe', lookup({ exists: () => Promise.resolve(false) })),
    ).rejects.toThrow('not found');
  });

  it('looks for a name in the registry, then in the Start Menu', async () => {
    const registeredPath = () => Promise.resolve('C:\\Chrome\\chrome.exe');

    expect(await findApp('chrome.exe', lookup({ registeredPath }))).toBe(
      'C:\\Chrome\\chrome.exe',
    );
    expect(await findApp('steam.exe', lookup())).toBe('C:\\Menu\\Steam.lnk');
    await expect(findApp('figma.exe', lookup())).rejects.toThrow('not found');
  });

  it('ignores the architecture some installers add to the shortcut', async () => {
    const shortcut = 'C:\\Menu\\OBS Studio (64bit).lnk';
    const startMenuShortcuts = () => Promise.resolve([shortcut]);

    expect(
      await findApp('OBS Studio.lnk', lookup({ startMenuShortcuts })),
    ).toBe(shortcut);
  });

  it('refuses a relative path', async () => {
    await expect(findApp('..\\steam.exe', lookup())).rejects.toThrow(
      'not found',
    );
  });

  it('reads the registry output in any language', () => {
    process.env.TAPDECK_TEST = 'C:\\Apps';
    const output = (value: string) =>
      `\r\nHKEY_LOCAL_MACHINE\\x\r\n    (Padrão)    ${value}\r\n\r\n`;

    expect(parseRegistryValue(output('REG_SZ    C:\\My App\\a.exe'))).toBe(
      'C:\\My App\\a.exe',
    );
    expect(
      parseRegistryValue(output('REG_EXPAND_SZ    "%TAPDECK_TEST%\\a.exe"')),
    ).toBe('C:\\Apps\\a.exe');
    expect(parseRegistryValue('')).toBeUndefined();
    delete process.env.TAPDECK_TEST;
  });
});

describe('listShortcuts', () => {
  it('finds nested shortcuts without following junctions', async () => {
    const root = mkdtempSync(join(tmpdir(), 'tapdeck-menu-'));
    const menu = join(root, 'Start Menu');
    mkdirSync(join(menu, 'Programs', 'Steam'), { recursive: true });
    mkdirSync(join(root, 'elsewhere'));
    writeFileSync(join(menu, 'Docker Desktop.lnk'), '');
    writeFileSync(join(menu, 'Programs', 'Steam', 'Steam.lnk'), '');
    writeFileSync(join(menu, 'desktop.ini'), '');
    writeFileSync(join(root, 'elsewhere', 'Hidden.lnk'), '');
    // Como a pasta "Programas" do Windows em português.
    symlinkSync(join(root, 'elsewhere'), join(menu, 'Programas'), 'junction');

    const found = await listShortcuts(menu);
    rmSync(root, { recursive: true, force: true });

    expect(found.sort()).toEqual([
      join(menu, 'Docker Desktop.lnk'),
      join(menu, 'Programs', 'Steam', 'Steam.lnk'),
    ]);
  });

  it('returns nothing for a folder it cannot read', async () => {
    expect(await listShortcuts(join(tmpdir(), 'tapdeck-missing'))).toEqual([]);
  });
});

describe('KeySession', () => {
  const makeChild = () =>
    Object.assign(new EventEmitter(), {
      stdin: new PassThrough(),
      stdout: new PassThrough(),
      stderr: new PassThrough(),
      kill: jest.fn(),
    });

  const setupSession = () => {
    const children: ReturnType<typeof makeChild>[] = [];
    const spawnProcess = jest.fn(() => {
      const child = makeChild();
      children.push(child);
      return child as unknown as ChildProcessWithoutNullStreams;
    });
    return {
      children,
      spawnProcess,
      session: new KeySession(spawnProcess as unknown as typeof spawn),
    };
  };

  it('sends only numbers and reuses the same process', async () => {
    const { session, children, spawnProcess } = setupSession();

    const presses = [session.send([17, 65]), session.send([175])];
    children[0].stdout.write('OK\r\nOK\r\n');
    await Promise.all(presses);

    children[0].stdin.end();
    expect(await text(children[0].stdin)).toBe('17,65\n175\n');
    expect(spawnProcess).toHaveBeenCalledTimes(1);
  });

  it('matches each reply to its request', async () => {
    const { session, children } = setupSession();
    const results = Promise.allSettled([session.send([1]), session.send([2])]);

    children[0].stdout.write('ERR\r\nOK\r\n');

    expect((await results).map(({ status }) => status)).toEqual([
      'rejected',
      'fulfilled',
    ]);
  });

  it('reads whether the sound is muted, in turn with the keys', async () => {
    const { session, children } = setupSession();
    const answers = Promise.all([
      session.isMuted(),
      session.send([173]),
      session.isMuted(),
    ]);

    children[0].stdout.write('UNMUTED\r\nOK\r\nMUTED\r\n');

    expect(await answers).toEqual([false, undefined, true]);
    children[0].stdin.end();
    expect(await text(children[0].stdin)).toBe('muted?\n173\nmuted?\n');
  });

  it('fails what was pending and opens another process after a crash', async () => {
    const { session, children } = setupSession();
    const pending = session.send([1]);
    children[0].emit('exit', 1);
    await expect(pending).rejects.toThrow('session ended');

    const next = session.send([2]);
    children[1].stdout.write('OK\r\n');

    await expect(next).resolves.toBeUndefined();
  });

  it('holds the keys before releasing, for programs that poll the keyboard', () => {
    expect(SCRIPT).toMatch(
      /Send \$code 0[\s\S]*Start-Sleep -Milliseconds 50\b[\s\S]*Send \$code 2/,
    );
  });

  it('kills a process that stops answering', async () => {
    jest.useFakeTimers();
    const { session, children } = setupSession();
    const outcome = expect(session.send([1])).rejects.toThrow('timed out');

    jest.advanceTimersByTime(5000);

    await outcome;
    expect(children[0].kill).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('closes the input when stopped', () => {
    const { session, children } = setupSession();
    session.stop();
    session.start();
    session.stop();

    expect(children[0].stdin.writableEnded).toBe(true);
  });
});
