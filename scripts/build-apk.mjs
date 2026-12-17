// Gera o APK, ainda sem a assinatura definitiva (scripts/sign-apk.mjs). São dois passos para que a
// chave nunca esteja por perto enquanto roda código de terceiros.
// Precisa de Java 17 e do Android SDK: use o GitHub Actions ou um contêiner.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { OUTPUT, releaseSettings, ROOT } from './release-settings.mjs';

const { version, cloudUrl } = releaseSettings();
const mobile = join(ROOT, 'apps/mobile');
const android = join(mobile, 'android');
const options = {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    TAPDECK_VERSION: version,
    EXPO_PUBLIC_TAPDECK_CLOUD_URL: cloudUrl,
  },
};

const prebuild = ['exec', 'expo', 'prebuild', '--platform', 'android', '--clean', '--no-install'];
execFileSync('pnpm', prebuild, { ...options, cwd: mobile });
execFileSync('./gradlew', ['app:assembleRelease', '--no-daemon'], { ...options, cwd: android });

mkdirSync(OUTPUT, { recursive: true });
copyFileSync(
  join(android, 'app/build/outputs/apk/release/app-release.apk'),
  join(OUTPUT, 'tapdeck-sem-assinatura.apk'),
);
