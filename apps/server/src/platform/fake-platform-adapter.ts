import { Logger } from '@nestjs/common';
import type { PlatformAdapter } from './platform-adapter';

type Call = {
  [M in keyof PlatformAdapter]: [M, ...Parameters<PlatformAdapter[M]>];
}[keyof PlatformAdapter];

/** Só registra as chamadas: usado nos testes e para desenvolver sem acionar o PC. */
export class FakePlatformAdapter implements PlatformAdapter {
  private readonly logger = new Logger(FakePlatformAdapter.name);
  readonly calls: Call[] = [];

  pressKeys: PlatformAdapter['pressKeys'] = (keys) =>
    this.record('pressKeys', keys);
  mediaKey: PlatformAdapter['mediaKey'] = (command) =>
    this.record('mediaKey', command);
  lock: PlatformAdapter['lock'] = () => this.record('lock');
  sleep: PlatformAdapter['sleep'] = () => this.record('sleep');
  openApp: PlatformAdapter['openApp'] = (target) =>
    this.record('openApp', target);
  openUrl: PlatformAdapter['openUrl'] = (url) => this.record('openUrl', url);

  private record(...call: Call): Promise<void> {
    this.calls.push(call);
    this.logger.log(`(simulado) ${JSON.stringify(call)}`);
    return Promise.resolve();
  }
}
