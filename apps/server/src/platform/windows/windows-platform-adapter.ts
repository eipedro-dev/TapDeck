import type { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import type { AppTarget, KeyName, MediaCommand } from '@tapdeck/shared';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import type { PlatformAdapter } from '../platform-adapter';
import { findApp } from './find-app';
import { KeySession } from './key-session';
import { MEDIA_KEYS, virtualKey } from './virtual-keys';

/** Abre um programa solto do servidor. Sempre com lista de argumentos, nunca com shell. */
function launchProgram(file: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      cwd: homedir(),
      detached: true,
      stdio: 'ignore',
      shell: false,
    });
    child.once('error', reject);
    child.once('spawn', () => {
      child.unref();
      resolve();
    });
  });
}

export class WindowsPlatformAdapter
  implements PlatformAdapter, OnModuleInit, OnModuleDestroy
{
  constructor(
    private readonly keys: Pick<
      KeySession,
      'start' | 'send' | 'isMuted' | 'stop'
    > = new KeySession(),
    private readonly launch: typeof launchProgram = launchProgram,
    private readonly find: (value: string) => Promise<string> = findApp,
  ) {}

  // Abre a sessão junto com o servidor, para o primeiro toque já ser rápido.
  onModuleInit(): void {
    this.keys.start();
  }

  onModuleDestroy(): void {
    this.keys.stop();
  }

  pressKeys(keys: KeyName[]): Promise<void> {
    return this.keys.send(keys.map(virtualKey));
  }

  mediaKey(command: MediaCommand): Promise<void> {
    return this.keys.send([MEDIA_KEYS[command]]);
  }

  isMuted(): Promise<boolean> {
    return this.keys.isMuted();
  }

  lock(): Promise<void> {
    return this.launch('rundll32.exe', ['user32.dll,LockWorkStation']);
  }

  sleep(): Promise<void> {
    return this.launch('rundll32.exe', [
      'powrprof.dll,SetSuspendState',
      '0,1,0',
    ]);
  }

  async openApp(target: AppTarget): Promise<void> {
    switch (target.kind) {
      case 'path': {
        const file = await this.find(target.value);
        // Atalho não é executável: quem sabe abrir é o Explorer.
        return /\.lnk$/i.test(file)
          ? this.launch('explorer.exe', [file])
          : this.launch(file, []);
      }
      case 'uwp':
        return this.launch('explorer.exe', [
          `shell:AppsFolder\\${target.value}`,
        ]);
      case 'protocol':
        return this.launch('explorer.exe', [target.value]);
    }
  }

  openUrl(url: string): Promise<void> {
    return this.launch('explorer.exe', [url]);
  }
}
