// Assina o APK com a chave do projeto. O Android só atualiza um app se a chave for a mesma, então
// ela precisa ser sempre esta (docs/PUBLICAR.md, passo 5).
import { execFileSync } from 'node:child_process';
import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { OUTPUT } from './release-settings.mjs';

const { ANDROID_HOME, ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD } = process.env;
if (!ANDROID_KEYSTORE_BASE64 || !ANDROID_KEYSTORE_PASSWORD) {
  throw new Error('Faltam os segredos ANDROID_KEYSTORE_BASE64 e ANDROID_KEYSTORE_PASSWORD.');
}

const tools = join(ANDROID_HOME ?? '', 'build-tools');
const newest = readdirSync(tools)
  .sort(new Intl.Collator('en', { numeric: true }).compare)
  .at(-1);
const apksigner = (...args) =>
  execFileSync(join(tools, newest, 'apksigner'), args, { stdio: 'inherit' });

const keystore = join(tmpdir(), 'tapdeck.p12');
const apk = join(OUTPUT, 'tapdeck.apk');
writeFileSync(keystore, Buffer.from(ANDROID_KEYSTORE_BASE64, 'base64'), { mode: 0o600 });
try {
  // A senha vai pelo ambiente: na linha de comando, outros programas poderiam vê-la.
  const key = [
    '--ks',
    keystore,
    '--ks-type',
    'PKCS12',
    '--ks-pass',
    'env:ANDROID_KEYSTORE_PASSWORD',
  ];
  apksigner('sign', ...key, '--out', apk, join(OUTPUT, 'tapdeck-sem-assinatura.apk'));
} finally {
  rmSync(keystore, { force: true });
}
apksigner('verify', '--print-certs', apk);
