import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Completa o `app.json` ao gerar o APK: a versão vem da tag publicada (`scripts/build-apk.mjs`). No
 * desenvolvimento não há versão, e fica a do `app.json`.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const version = process.env.TAPDECK_VERSION ?? config.version ?? '0.0.0';
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  return {
    ...config,
    name: config.name ?? 'Tapdeck',
    slug: config.slug ?? 'mobile',
    version,
    android: {
      ...config.android,
      // O Android só atualiza o app se este número crescer: 1.2.3 vira 10203.
      versionCode: major * 10_000 + minor * 100 + patch || 1,
    },
  };
};
