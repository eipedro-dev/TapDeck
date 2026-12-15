import { DEFAULT_LAYOUT, LIBRARY } from '@tapdeck/shared';
import { FakePlatformAdapter } from '../platform/fake-platform-adapter';
import { ActionDispatcher } from './action-dispatcher';

const setup = () => {
  const adapter = new FakePlatformAdapter();
  return { adapter, dispatcher: new ActionDispatcher(adapter) };
};

describe('ActionDispatcher', () => {
  it.each([
    [{ type: 'media', command: 'volume_up' }, ['mediaKey', 'volume_up']],
    [{ type: 'system', command: 'lock' }, ['lock']],
    [{ type: 'system', command: 'sleep' }, ['sleep']],
    [{ type: 'hotkey', keys: ['Win', 'D'] }, ['pressKeys', ['Win', 'D']]],
    [
      { type: 'open_app', target: { kind: 'path', value: 'chrome.exe' } },
      ['openApp', { kind: 'path', value: 'chrome.exe' }],
    ],
    [
      { type: 'open_url', url: 'https://example.com' },
      ['openUrl', 'https://example.com'],
    ],
  ])('runs %j', async (action, call) => {
    const { adapter, dispatcher } = setup();

    expect(await dispatcher.dispatch(action)).toMatchObject({ ok: true });
    expect(adapter.calls).toEqual([call]);
  });

  it.each([
    ['a file URL', { type: 'open_url', url: 'file:///C:/Windows' }],
    [
      'a script',
      { type: 'open_app', target: { kind: 'path', value: 'a.bat' } },
    ],
    [
      'a protocol outside the allowlist',
      { type: 'open_app', target: { kind: 'protocol', value: 'calc:' } },
    ],
    ['an unknown type', { type: 'command', value: 'shutdown' }],
    ['extra arguments', { type: 'system', command: 'lock', args: ['x'] }],
    ['nothing', undefined],
  ])('refuses %s without touching the system', async (_, action) => {
    const { adapter, dispatcher } = setup();

    expect(await dispatcher.dispatch(action)).toMatchObject({
      ok: false,
      errorCode: 'ACTION_FAILED',
    });
    expect(adapter.calls).toEqual([]);
  });

  it('turns an adapter failure into ACTION_FAILED', async () => {
    const { adapter, dispatcher } = setup();
    adapter.lock = () => Promise.reject(new Error('boom'));

    expect(
      await dispatcher.dispatch({ type: 'system', command: 'lock' }),
    ).toMatchObject({ ok: false, errorCode: 'ACTION_FAILED' });
  });

  it('runs every button of the default layout and of the library', async () => {
    const { dispatcher } = setup();
    const actions = [
      ...DEFAULT_LAYOUT.pages.flatMap((page) => page.buttons),
      ...LIBRARY.filter((item) => item.action),
    ].map(({ action }) => action);

    for (const action of actions) {
      expect(await dispatcher.dispatch(action)).toMatchObject({ ok: true });
    }
  });
});
