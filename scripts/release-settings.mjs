// O que muda a cada versão publicada. Vem do ambiente, porque quem gera é o GitHub Actions
// (.github/workflows/release.yml). Nada daqui é segredo.
import { resolve } from 'node:path';

export const ROOT = resolve(import.meta.dirname, '..');
/** Onde ficam os arquivos prontos. A pasta não vai para o Git. */
export const OUTPUT = resolve(ROOT, 'dist');

/** Lê a versão e o endereço da nuvem, ou para a geração com o motivo. */
export function releaseSettings({ TAPDECK_VERSION = '', TAPDECK_CLOUD_URL = '' } = process.env) {
  const version = TAPDECK_VERSION.replace(/^v/, '');
  // Cada parte vai até 99 porque o número interno do APK é feito delas (apps/mobile/app.config.ts).
  if (!/^\d{1,2}\.\d{1,2}\.\d{1,2}$/.test(version)) {
    throw new Error('TAPDECK_VERSION precisa ser como 1.2.3. Ela vem da tag: v1.2.3.');
  }
  // O endereço fica gravado nos programas. Sem HTTPS, a senha viajaria aberta pela internet.
  if (!/^https:\/\/[a-z0-9.-]+\/?$/i.test(TAPDECK_CLOUD_URL)) {
    throw new Error('TAPDECK_CLOUD_URL precisa ser o endereço da web, como https://exemplo.com.');
  }
  return { version, cloudUrl: new URL(TAPDECK_CLOUD_URL).origin };
}
