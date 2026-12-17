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
      webDir: join(__dirname, '../../../web/dist'),
    });
    expect(loadConfig(env, 'linux').adapter).toBe('fake');
  });

  it('reads the environment', () => {
    const env = {
      TAPDECK_PORT: '4000',
      TAPDECK_DATA_DIR: '/data',
      TAPDECK_ADAPTER: 'fake',
      TAPDECK_HOST: '192.168.0.9',
    };

    expect(loadConfig(env, 'win32')).toMatchObject({
      port: 4000,
      dataDir: '/data',
      adapter: 'fake',
      host: '192.168.0.9',
    });
  });

  it.each([
    { TAPDECK_PORT: 'abc' },
    { TAPDECK_PORT: '70000' },
    { TAPDECK_ADAPTER: 'mac' },
    { TAPDECK_HOST: 'evil.example' },
  ])('rejects %j', (env) => {
    expect(() => loadConfig(env, 'win32')).toThrow('Configuração inválida');
  });
});
