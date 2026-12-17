import { type ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

// Folga para a primeira tecla: o PowerShell leva cerca de 1 s para abrir.
const REPLY_TIMEOUT_MS = 5000;
/**
 * O OBS e alguns jogos não recebem a tecla: olham o teclado de tempos em tempos. Um toque
 * instantâneo cairia entre duas olhadas. A ação sai no apertar, então a espera não a atrasa.
 */
const HOLD_MS = 50;

// A leitura do mudo usa a Core Audio do Windows. Só o `GetMute` interessa: os outros métodos estão
// ali para ele cair na posição certa da interface.
const CSHARP = `
using System;
using System.Runtime.InteropServices;
namespace Tapdeck {
  public static class Keys {
    [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  }
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class DeviceEnumerator { }
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IDeviceEnumerator { void Skip1(); void GetDefaultAudioEndpoint(int flow, int role, out IDevice device); }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IDevice { void Activate(ref Guid id, int context, IntPtr parameters, [MarshalAs(UnmanagedType.IUnknown)] out object volume); }
  [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IVolume {
    void Skip1(); void Skip2(); void Skip3(); void Skip4(); void Skip5(); void Skip6();
    void Skip7(); void Skip8(); void Skip9(); void Skip10(); void Skip11(); void Skip12();
    void GetMute([MarshalAs(UnmanagedType.Bool)] out bool muted);
  }
  public static class Sound {
    public static bool IsMuted() {
      IDevice device; object volume; bool muted;
      ((IDeviceEnumerator)new DeviceEnumerator()).GetDefaultAudioEndpoint(0, 0, out device);
      Guid id = typeof(IVolume).GUID;
      device.Activate(ref id, 23, IntPtr.Zero, out volume);
      ((IVolume)volume).GetMute(out muted);
      return muted;
    }
  }
}`;

const ASK_MUTED = 'muted?';

// Lê uma linha de códigos numéricos por atalho ("17,16,27"), pressiona na ordem e solta ao
// contrário. A única outra linha é a pergunta do mudo. Nada do que chega é interpretado como comando.
export const SCRIPT = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition '${CSHARP}'
function Send([int]$code, [int]$up) {
  $flags = (($code -shr 8) -band 1) -bor $up
  [Tapdeck.Keys]::keybd_event([byte]($code -band 255), 0, [uint32]$flags, [UIntPtr]::Zero)
}
while ($null -ne ($line = [Console]::In.ReadLine())) {
  try {
    if ($line -eq '${ASK_MUTED}') {
      [Console]::Out.WriteLine($(if ([Tapdeck.Sound]::IsMuted()) { 'MUTED' } else { 'UNMUTED' }))
      continue
    }
    [int[]]$codes = $line.Split(',')
    foreach ($code in $codes) { Send $code 0 }
    Start-Sleep -Milliseconds ${HOLD_MS}
    [array]::Reverse($codes)
    foreach ($code in $codes) { Send $code 2 }
    [Console]::Out.WriteLine('OK')
  } catch { [Console]::Out.WriteLine('ERR') }
}`;

const REPLIES = ['OK', 'MUTED', 'UNMUTED', 'ERR'];

interface Pending {
  resolve: (reply: string) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

/** Um único PowerShell aberto que injeta teclas e lê o mudo (ADR-009). Se ele morrer, o próximo toque abre outro. */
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

  async send(codes: number[]): Promise<void> {
    await this.ask(codes.join(','));
  }

  async isMuted(): Promise<boolean> {
    return (await this.ask(ASK_MUTED)) === 'MUTED';
  }

  private ask(line: string): Promise<string> {
    const child = this.start();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill();
        this.fail(child, new Error('PowerShell session timed out'));
      }, REPLY_TIMEOUT_MS);
      this.pending.push({ resolve, reject, timer });
      child.stdin.write(`${line}\n`);
    });
  }

  stop(): void {
    this.child?.stdin.end();
  }

  /** As respostas chegam na mesma ordem dos pedidos. */
  private settle(line: string): void {
    if (!REPLIES.includes(line)) return;
    const next = this.pending.shift();
    if (!next) return;
    clearTimeout(next.timer);
    if (line === 'ERR') next.reject(new Error('PowerShell session failed'));
    else next.resolve(line);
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
