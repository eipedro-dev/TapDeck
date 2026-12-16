import { Id } from '@tapdeck/shared';
import { readFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import type { NewDevice } from './device.repository';

const LegacyDevices = z.array(
  z.object({
    id: Id,
    name: z.string(),
    tokenHash: z.string().regex(/^[0-9a-f]{64}$/),
    createdAt: z.number().int(),
  }),
);

/**
 * Traz os aparelhos do `devices.json`, usado antes do banco, para ninguém precisar parear de
 * novo. O arquivo é renomeado, não apagado.
 */
export function importLegacyDevices(
  dataDir: string,
  save: (devices: NewDevice[]) => void,
): void {
  const file = join(dataDir, 'devices.json');
  let content: string;
  try {
    content = readFileSync(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw error;
  }
  let devices: NewDevice[];
  try {
    devices = LegacyDevices.parse(JSON.parse(content));
  } catch (cause) {
    // Não segue sem avisar: os aparelhos sumiriam da lista.
    throw new Error(
      `${file} está corrompido. Apague o arquivo e pareie de novo.`,
      { cause },
    );
  }
  save(devices);
  renameSync(file, `${file}.importado`);
}
