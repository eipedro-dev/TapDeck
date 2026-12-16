// Gera o `tapdeck-pc.zip`: o programa do PC com o Node dentro, para quem não tem nada instalado.
// Rode no Windows, depois de `pnpm build:packages` e `pnpm --filter @tapdeck/server build`.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { OUTPUT, releaseSettings, ROOT } from './release-settings.mjs';

const { version, cloudUrl } = releaseSettings();
const server = join(ROOT, 'apps/server');
const folder = join(OUTPUT, 'pc');
const app = join(folder, 'app');
// O programa procura o `package.json` duas pastas acima dele e as migrations ao lado.
const bundle = join(app, 'dist/tapdeck');

rmSync(folder, { recursive: true, force: true });
mkdirSync(bundle, { recursive: true });

// Tudo em um arquivo só: com as dependências soltas seriam milhares, e extrair levaria minutos.
await build({
  absWorkingDir: server,
  entryPoints: ['dist/main.js'],
  outfile: join(bundle, 'main.js'),
  bundle: true,
  platform: 'node',
  target: 'node24',
  // O SQLite é um módulo nativo: esta entrada leva só o do Windows.
  alias: { 'better-sqlite3': 'better-sqlite3/win32-x64' },
  loader: { '.node': 'copy' },
  // O Nest só usa estes pacotes se estiverem instalados, e aqui não estão.
  external: ['@nestjs/microservices', 'class-transformer', 'class-validator'],
  legalComments: 'linked',
  logLevel: 'warning',
});
cpSync(join(server, 'dist/database/migrations'), join(bundle, 'migrations'), { recursive: true });
writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'tapdeck', version }));
copyFileSync(process.execPath, join(app, 'node.exe'));
copyFileSync(join(ROOT, 'scripts/windows-firewall.ps1'), join(app, 'firewall.ps1'));

// Os arquivos que a pessoa abre. O `.cmd` só funciona com as linhas no padrão do Windows.
const visible = readdirSync(join(server, 'windows'));
for (const file of visible) {
  const text = readFileSync(join(server, 'windows', file), 'utf8')
    .replaceAll('{{NUVEM}}', cloudUrl)
    .replace(/\r?\n/g, '\r\n');
  writeFileSync(join(folder, file), text);
}

// O `tar` que vem com o Windows também grava `.zip`.
const zip = join(OUTPUT, 'tapdeck-pc.zip');
rmSync(zip, { force: true });
const tar = join(process.env.SystemRoot ?? 'C:/Windows', 'System32/tar.exe');
execFileSync(tar, ['-a', '-c', '-f', zip, '-C', folder, 'app', ...visible], { stdio: 'inherit' });
console.log(`Tapdeck ${version} para ${cloudUrl}: ${zip}`);
