import type { AppTarget, KeyName, MediaCommand } from '@tapdeck/shared';

/** Tudo que o Tapdeck sabe fazer no sistema operacional. Só o `ActionDispatcher` chama. */
export interface PlatformAdapter {
  pressKeys(keys: KeyName[]): Promise<void>;
  mediaKey(command: MediaCommand): Promise<void>;
  /** O som do sistema está mudo? */
  isMuted(): Promise<boolean>;
  lock(): Promise<void>;
  sleep(): Promise<void>;
  openApp(target: AppTarget): Promise<void>;
  openUrl(url: string): Promise<void>;
}

export const PLATFORM_ADAPTER = Symbol('PLATFORM_ADAPTER');
