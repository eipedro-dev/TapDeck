import { describe, expect, it } from 'vitest';
import { ActionSchema } from '../src';

const valid = (input: unknown) => ActionSchema.safeParse(input).success;

describe('ActionSchema', () => {
  it('accepts the supported action types', () => {
    expect(valid({ type: 'media', command: 'volume_up' })).toBe(true);
    expect(valid({ type: 'system', command: 'lock' })).toBe(true);
    expect(valid({ type: 'hotkey', keys: ['Win', 'D'] })).toBe(true);
    expect(valid({ type: 'open_url', url: 'https://example.com/path?q=1' })).toBe(true);
    expect(valid({ type: 'open_app', target: { kind: 'path', value: 'C:\\Apps\\app.exe' } })).toBe(
      true,
    );
    expect(
      valid({
        type: 'open_app',
        target: { kind: 'uwp', value: 'Microsoft.WindowsCalculator_8wekyb3d8bbwe!App' },
      }),
    ).toBe(true);
  });

  it('rejects unknown action types and commands', () => {
    expect(valid({ type: 'shell', command: 'calc.exe' })).toBe(false);
    expect(valid({ type: 'media', command: 'format_disk' })).toBe(false);
    expect(valid({ type: 'system', command: 'shutdown' })).toBe(false);
  });

  it('allows only http(s) URLs in open_url', () => {
    for (const url of [
      'file:///C:/Windows/System32/cmd.exe',
      'javascript:alert(1)',
      'ms-msdt:/id',
      'ftp://example.com',
      'https://exa mple.com',
      'example.com',
      '',
    ]) {
      expect(valid({ type: 'open_url', url }), url).toBe(false);
    }
  });

  it('does not accept arguments in open_app (no hidden custom command)', () => {
    expect(
      valid({
        type: 'open_app',
        target: { kind: 'path', value: 'C:\\Apps\\app.exe' },
        args: ['--flag'],
      }),
    ).toBe(false);
  });

  it('accepts only .exe/.lnk paths without shell or control characters', () => {
    const path = (value: string) => ({ type: 'open_app', target: { kind: 'path', value } });
    expect(valid(path('C:\\Scripts\\run.bat'))).toBe(false);
    expect(valid(path('C:\\Scripts\\run.ps1'))).toBe(false);
    expect(valid(path('C:\\Apps\\a.exe | calc.exe'))).toBe(false);
    expect(valid(path('C:\\Apps\\a"b.exe'))).toBe(false);
    expect(valid(path('C:\\Apps\\a\u0000.exe'))).toBe(false);
    expect(valid(path('C:\\Atalhos\\App.lnk'))).toBe(true);
  });

  it('refuses programs that live on another machine', () => {
    const path = (value: string) => valid({ type: 'open_app', target: { kind: 'path', value } });
    for (const value of [
      '\\\\other-pc\\share\\a.exe',
      '//other-pc/share/a.exe',
      '\\/other-pc\\a.lnk',
      '\\\\?\\UNC\\other-pc\\share\\a.exe',
      'file://other-pc/a.lnk',
      'https://evil.example/a.exe',
      'C:\\a.txt:hidden.exe',
    ]) {
      expect(path(value), value).toBe(false);
    }
    for (const value of ['chrome.exe', 'D:\\Jogos\\a.exe', 'C:/Apps/a.lnk']) {
      expect(path(value), value).toBe(true);
    }
  });

  it('allows only allowlisted protocols', () => {
    expect(valid({ type: 'open_app', target: { kind: 'protocol', value: 'ms-settings:' } })).toBe(
      true,
    );
    expect(valid({ type: 'open_app', target: { kind: 'protocol', value: 'ms-msdt:' } })).toBe(
      false,
    );
    expect(valid({ type: 'open_app', target: { kind: 'protocol', value: 'javascript:' } })).toBe(
      false,
    );
  });

  it('validates hotkeys: known keys, 1–5 keys, no duplicates', () => {
    expect(valid({ type: 'hotkey', keys: [] })).toBe(false);
    expect(valid({ type: 'hotkey', keys: ['Ctrl', 'Ctrl'] })).toBe(false);
    expect(valid({ type: 'hotkey', keys: ['Ctrl', 'Alt', 'Shift', 'Win', 'F5', 'A'] })).toBe(false);
    expect(valid({ type: 'hotkey', keys: ['Ctrl', 'Banana'] })).toBe(false);
  });

  it('rejects unknown extra properties (strict objects)', () => {
    expect(valid({ type: 'media', command: 'mute', extra: true })).toBe(false);
  });
});
