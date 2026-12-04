// Diagnóstico do ambiente: node scripts/doctor.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import process from 'node:process';

const isWindows = process.platform === 'win32';
let problems = 0;

const ok = (msg) => console.log(`  [ok]    ${msg}`);
const warn = (msg) => {
  problems += 1;
  console.log(`  [aviso] ${msg}`);
};

function run(cmd, args) {
  const result = spawnSync(cmd, args, { encoding: 'utf8', shell: isWindows });
  return result.status === 0 ? result.stdout.trim().split('\n')[0] : null;
}

console.log('Tapdeck doctor\n');

const major = Number(process.versions.node.split('.')[0]);
if (major >= 22) ok(`Node ${process.versions.node}`);
else warn(`Node ${process.versions.node}: o projeto pede Node >= 22 (veja .nvmrc)`);

const pnpm = run('pnpm', ['-v']);
if (pnpm) ok(`pnpm ${pnpm}`);
else warn('pnpm não encontrado (rode: corepack enable)');

const git = run('git', ['--version']);
if (git) ok(git);
else warn('git não encontrado');

const adb = run('adb', ['version']);
if (adb) ok(`adb: ${adb}`);
else warn('adb não encontrado (instale o Android platform-tools para usar o A10 por USB)');

let inWsl = false;
if (process.platform === 'linux') {
  try {
    inWsl = /microsoft/i.test(readFileSync('/proc/version', 'utf8'));
  } catch {
    inWsl = false;
  }
}
if (inWsl) {
  warn(
    'Você está no WSL. O servidor do Tapdeck precisa rodar no Windows NATIVO ' +
      '(WSL não controla o Windows e o celular não alcança o WSL2 com facilidade).',
  );
} else if (isWindows) {
  ok('Windows nativo (ideal para o servidor)');
} else {
  warn(
    `Sistema ${process.platform}: ações do Windows só rodam no Windows (use FakePlatformAdapter)`,
  );
}

console.log('\nEndereços de rede privados (use um deles no celular):');
let found = false;
for (const [name, addrs] of Object.entries(networkInterfaces())) {
  for (const addr of addrs ?? []) {
    if (addr.family === 'IPv4' && !addr.internal) {
      found = true;
      console.log(`  ${addr.address}  (${name})`);
    }
  }
}
if (!found) warn('nenhum IPv4 de rede encontrado');

console.log(problems === 0 ? '\nTudo certo.' : `\n${problems} ponto(s) de atenção.`);
