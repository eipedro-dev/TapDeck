import { join } from 'node:path';
import { loadConfig } from './config';

describe('loadConfig', () => {
  it('uses the defaults of each platform', () => {
    const env = { APPDATA: 'C:\\AppData' };

    expect(loadConfig(env, 'win32')).toEqual({
      port: 3737,
      dataDir: join('C:\\AppData', 'Tapdeck'),
      adapter: 'windows',
      host: undefined,
      cloudOrigin: 'http://localhost:3800',
    });
    expect(loadConfig(env, 'linux').adapter).toBe('fake');
  });

  it('reads the environment', () => {
    const env = {
      TAPDECK_PORT: '4000',
      TAPDECK_DATA_DIR: '/data',
      TAPDECK_ADAPTER: 'fake',
      TAPDECK_HOST: '192.168.0.9',
      TAPDECK_CLOUD_URL: 'https://tapdeck.example/qualquer',
    };

    expect(loadConfig(env, 'win32')).toMatchObject({
      port: 4000,
      dataDir: '/data',
      adapter: 'fake',
      host: '192.168.0.9',
      cloudOrigin: 'https://tapdeck.example',
    });
  });

  it.each([
    { TAPDECK_PORT: 'abc' },
    { TAPDECK_PORT: '70000' },
    { TAPDECK_ADAPTER: 'mac' },
    { TAPDECK_HOST: 'evil.example' },
    // O token do PC nunca viaja aberto pela internet.
    { TAPDECK_CLOUD_URL: 'http://tapdeck.example' },
    { TAPDECK_CLOUD_URL: 'http://192.168.0.9.evil.example' },
    { TAPDECK_CLOUD_URL: 'ftp://localhost' },
    { TAPDECK_CLOUD_URL: 'tapdeck.example' },
  ])('rejects %j', (env) => {
    expect(() => loadConfig(env, 'win32')).toThrow('Configuração inválida');
  });
});
