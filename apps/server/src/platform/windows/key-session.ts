import { type ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

// Folga para a primeira tecla: o PowerShell leva cerca de 1 s para abrir.
const REPLY_TIMEOUT_MS = 5000;
/**
 * O OBS e alguns jogos não recebem a tecla: olham o teclado de tempos em tempos. Um toque
 * instantâneo cairia entre duas olhadas. A ação sai no apertar, então a espera não a atrasa.
 */
const HOLD_MS = 50;

// Lê uma linha de códigos numéricos por atalho ("17,16,27"), pressiona na ordem e solta ao
// contrário. Nada do que chega é interpretado como comando.
export const SCRIPT = `
$ErrorActionPreference = 'Stop'
Add-Type -Namespace Tapdeck -Name Keys -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);'
function Send([int]$code, [int]$up) {
  $flags = (($code -shr 8) -band 1) -bor $up
  [Tapdeck.Keys]::keybd_event([byte]($code -band 255), 0, [uint32]$flags, [UIntPtr]::Zero)
}
while ($null -ne ($line = [Console]::In.ReadLine())) {
  try {
    [int[]]$codes = $line.Split(',')
    foreach ($code in $codes) { Send $code 0 }
    Start-Sleep -Milliseconds ${HOLD_MS}
    [array]::Reverse($codes)
    foreach ($code in $codes) { Send $code 2 }
    [Console]::Out.WriteLine('OK')
  } catch { [Console]::Out.WriteLine('ERR') }
}`;

interface Pending {
  resolve: () => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

/** Um único PowerShell aberto que injeta teclas (ADR-009). Se ele morrer, o próximo toque abre outro. */
export class KeySession {
  private child: ChildProcessWithoutNullStreams | null = null;
  private pending: Pending[] = [];

  constructor(private readonly spawnProcess: typeof spawn = spawn) {}

  start(): ChildProcessWithoutNullStreams {
    if (this.child) return this.child;
    const child = this.spawnProcess(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-EncodedCommand',
        Buffer.from(SCRIPT, 'utf16le').toString('base64'),
      ],
      { stdio: 'pipe', shell: false, windowsHide: true },
    );
    this.child = child;
    createInterface({ input: child.stdout }).on('line', (line) =>
      this.settle(line),
    );
    child.stderr.resume();
    // Escrever num processo que acabou de morrer falha aqui; o `exit` abaixo trata.
    child.stdin.on('error', () => {});
    child.once('error', (error) => this.fail(child, error));
    child.once('exit', () =>
      this.fail(child, new Error('PowerShell session ended')),
    );
    return child;
  }

  send(codes: number[]): Promise<void> {
    const child = this.start();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill();
        this.fail(child, new Error('PowerShell session timed out'));
      }, REPLY_TIMEOUT_MS);
      this.pending.push({ resolve, reject, timer });
      child.stdin.write(`${codes.join(',')}\n`);
    });
  }

  stop(): void {
    this.child?.stdin.end();
  }

  /** As respostas chegam na mesma ordem dos pedidos. */
  private settle(line: string): void {
    if (line !== 'OK' && line !== 'ERR') return;
    const next = this.pending.shift();
    if (!next) return;
    clearTimeout(next.timer);
    if (line === 'OK') next.resolve();
    else next.reject(new Error('Key injection failed'));
  }

  private fail(child: ChildProcessWithoutNullStreams, error: Error): void {
    // Evento atrasado de um processo que já foi trocado.
    if (this.child !== child) return;
    this.child = null;
    const pending = this.pending;
    this.pending = [];
    for (const { reject, timer } of pending) {
      clearTimeout(timer);
      reject(error);
    }
  }
}
