// Spike S1 — executar ações no Windows a partir do Node, sem dependências nativas.
// Rode no Windows NATIVO (PowerShell), não no WSL:   node spikes/s1-windows/run.mjs list
//
//   node run.mjs list
//   node run.mjs <comando> [--warm]      ex.: volume-up, lock, calc, hotkey:Win+D, url:https://example.com
//   node run.mjs bench [N]               mede latência: um PowerShell por chamada (cold) x sessão aberta (warm)
//   node run.mjs sleep --yes             suspende o PC (cuidado)
//   node run.mjs --dry <comando>         só imprime o que seria executado (funciona em qualquer SO)
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { performance } from 'node:perf_hooks';
import process from 'node:process';

const VK = {
  Ctrl: 0x11,
  Shift: 0x10,
  Alt: 0x12,
  Win: 0x5b,
  Tab: 0x09,
  Esc: 0x1b,
  Enter: 0x0d,
  Space: 0x20,
  PrintScreen: 0x2c,
  VolumeMute: 0xad,
  VolumeDown: 0xae,
  VolumeUp: 0xaf,
  MediaNext: 0xb0,
  MediaPrev: 0xb1,
  MediaStop: 0xb2,
  MediaPlayPause: 0xb3,
};

function vkOf(name) {
  if (name in VK) return VK[name];
  if (/^[A-Z]$/.test(name)) return name.charCodeAt(0); // VK_A..VK_Z = 0x41..0x5A
  if (/^[0-9]$/.test(name)) return name.charCodeAt(0); // VK_0..VK_9 = 0x30..0x39
  const f = /^F([1-9]|1[0-2])$/.exec(name);
  if (f) return 0x70 + Number(f[1]) - 1;
  throw new Error(`tecla desconhecida: ${name}`);
}

const keys = (...names) => `Send-Keys @(${names.map(vkOf).join(',')})`;

const PS_INIT = [
  `Add-Type -Namespace Tapdeck -Name Keys -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);'`,
  `function Send-Keys([int[]]$codes) { foreach ($c in $codes) { [Tapdeck.Keys]::keybd_event([byte]$c, 0, 0, [UIntPtr]::Zero) }; [array]::Reverse($codes); foreach ($c in $codes) { [Tapdeck.Keys]::keybd_event([byte]$c, 0, 2, [UIntPtr]::Zero) } }`,
].join('\n');

const exe = (file, ...args) => ({ exe: [file, args] });
const COMMANDS = {
  'volume-up': { ps: keys('VolumeUp') },
  'volume-down': { ps: keys('VolumeDown') },
  mute: { ps: keys('VolumeMute') },
  'play-pause': { ps: keys('MediaPlayPause') },
  next: { ps: keys('MediaNext') },
  prev: { ps: keys('MediaPrev') },
  stop: { ps: keys('MediaStop') },
  screenshot: { ps: keys('Win', 'PrintScreen') },
  snip: { ps: keys('Win', 'Shift', 'S') },
  record: { ps: keys('Win', 'Alt', 'R') },
  desktop: { ps: keys('Win', 'D') },
  'alt-tab': { ps: keys('Alt', 'Tab') },
  lock: exe('rundll32.exe', 'user32.dll,LockWorkStation'),
  sleep: { ...exe('rundll32.exe', 'powrprof.dll,SetSuspendState', '0,1,0'), dangerous: true },
  calc: exe('explorer.exe', 'shell:AppsFolder\\Microsoft.WindowsCalculator_8wekyb3d8bbwe!App'),
  settings: exe('explorer.exe', 'ms-settings:'),
};

function resolve(name) {
  if (name.startsWith('hotkey:')) return { ps: keys(...name.slice(7).split('+')) };
  if (name.startsWith('url:')) {
    const url = name.slice(4);
    if (!/^https?:\/\/\S+$/i.test(url)) throw new Error('somente http(s)');
    return exe('explorer.exe', url);
  }
  const cmd = COMMANDS[name];
  if (!cmd) throw new Error(`comando desconhecido: ${name} (use "list")`);
  return cmd;
}

const encode = (script) => Buffer.from(script, 'utf16le').toString('base64');
const PS_ARGS = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass'];

/** COLD: um processo PowerShell novo por ação. */
function runCold(cmd) {
  return new Promise((resolvePromise, reject) => {
    if (cmd.exe) {
      const child = spawn(cmd.exe[0], cmd.exe[1], {
        detached: true,
        stdio: 'ignore',
        shell: false,
      });
      child.once('error', reject);
      child.once('spawn', () => {
        child.unref();
        resolvePromise();
      });
      return;
    }
    const child = spawn(
      'powershell.exe',
      [...PS_ARGS, '-EncodedCommand', encode(`${PS_INIT}\n${cmd.ps}`)],
      { stdio: 'ignore', shell: false },
    );
    child.once('error', reject);
    child.once('exit', (code) =>
      code === 0 ? resolvePromise() : reject(new Error(`powershell saiu com código ${code}`)),
    );
  });
}

/** WARM: um PowerShell fica aberto lendo comandos (uma linha por ação). */
class WarmSession {
  constructor() {
    const loop = [
      PS_INIT,
      `while (($line = [Console]::In.ReadLine()) -ne $null) {`,
      `  try { Invoke-Expression $line } catch { Write-Output ("ERR " + $_) }`,
      `  Write-Output '__DONE__'`,
      `}`,
    ].join('\n');
    this.child = spawn('powershell.exe', [...PS_ARGS, '-EncodedCommand', encode(loop)], {
      stdio: ['pipe', 'pipe', 'inherit'],
      shell: false,
    });
    this.waiting = [];
    createInterface({ input: this.child.stdout }).on('line', (line) => {
      if (line === '__DONE__') this.waiting.shift()?.();
      else if (line.startsWith('ERR ')) console.error(line);
    });
  }
  send(psLine) {
    return new Promise((done) => {
      this.waiting.push(done);
      this.child.stdin.write(`${psLine}\n`);
    });
  }
  close() {
    this.child.stdin.end();
  }
}

const pct = (sorted, p) =>
  sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
const stats = (label, samples) => {
  const s = [...samples].sort((a, b) => a - b);
  console.log(
    `${label}: p50=${pct(s, 50).toFixed(0)}ms  p95=${pct(s, 95).toFixed(0)}ms  max=${s.at(-1).toFixed(0)}ms  (n=${s.length})`,
  );
};

async function bench(n) {
  const up = COMMANDS['volume-up'].ps;
  const down = COMMANDS['volume-down'].ps;
  console.log(
    `Bench com ${n} chamadas (volume sobe/desce alternado; o volume final volta ao inicial).`,
  );
  const cold = [];
  for (let i = 0; i < n; i += 1) {
    const t = performance.now();
    await runCold({ ps: i % 2 === 0 ? up : down });
    cold.push(performance.now() - t);
  }
  stats('COLD (um PowerShell por ação)', cold);

  const session = new WarmSession();
  await session.send('$null'); // aquece
  const warm = [];
  for (let i = 0; i < n; i += 1) {
    const t = performance.now();
    await session.send(i % 2 === 0 ? up : down);
    warm.push(performance.now() - t);
  }
  session.close();
  stats('WARM (sessão aberta)', warm);
  console.log(
    '\nMeta do PRD: toque → ação p95 <= 250 ms (inclui rede). Registre estes números em docs/spikes.md.',
  );
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const warm = args.includes('--warm');
  const yes = args.includes('--yes');
  const [name, extra] = args.filter((a) => !a.startsWith('--'));

  if (!name || name === 'list') {
    console.log('Comandos:', Object.keys(COMMANDS).join(', '));
    console.log('Também: hotkey:Ctrl+Shift+Esc | url:https://exemplo.com | bench [N]');
    return;
  }
  if (!dry && process.platform !== 'win32') {
    console.error(
      'Rode no Windows nativo (PowerShell). Use --dry para só ver o que seria executado.',
    );
    process.exit(1);
  }
  if (name === 'bench') return bench(Number(extra ?? 30));

  const cmd = resolve(name);
  if (cmd.dangerous && !yes) {
    console.error(`"${name}" afeta o PC (suspende). Confirme com --yes.`);
    process.exit(1);
  }
  if (dry) {
    console.log(cmd.exe ? `spawn ${JSON.stringify(cmd.exe)}` : `${PS_INIT}\n${cmd.ps}`);
    return;
  }
  const t = performance.now();
  if (warm && cmd.ps) {
    const session = new WarmSession();
    await session.send(cmd.ps);
    session.close();
  } else {
    await runCold(cmd);
  }
  console.log(`ok: ${name} em ${(performance.now() - t).toFixed(0)} ms`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
