import { Inject, Injectable } from '@nestjs/common';
import { Id } from '@tapdeck/shared';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { APP_CONFIG, type AppConfig } from '../config/config';

const StoredDevice = z.object({
  id: Id,
  name: z.string(),
  tokenHash: z.string().regex(/^[0-9a-f]{64}$/),
  createdAt: z.number().int(),
});
export type StoredDevice = z.infer<typeof StoredDevice>;

/** Aparelhos pareados em `devices.json`. Provisório: vira tabela SQLite na T2.2. */
@Injectable()
export class DeviceRepository {
  private readonly file: string;
  private devices: StoredDevice[];

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    mkdirSync(config.dataDir, { recursive: true });
    this.file = join(config.dataDir, 'devices.json');
    this.devices = this.read();
  }

  list(): readonly StoredDevice[] {
    return this.devices;
  }

  add(device: StoredDevice): void {
    const devices = [...this.devices, device];
    // Grava ao lado e renomeia: uma queda no meio não corrompe o arquivo.
    const temporary = `${this.file}.tmp`;
    writeFileSync(temporary, JSON.stringify(devices, null, 2), { mode: 0o600 });
    renameSync(temporary, this.file);
    this.devices = devices;
  }

  private read(): StoredDevice[] {
    let content: string;
    try {
      content = readFileSync(this.file, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
    try {
      return z.array(StoredDevice).parse(JSON.parse(content));
    } catch (cause) {
      // Não recomeça do zero: isso apagaria os pareamentos sem avisar.
      throw new Error(
        `${this.file} está corrompido. Apague o arquivo e pareie de novo.`,
        { cause },
      );
    }
  }
}
