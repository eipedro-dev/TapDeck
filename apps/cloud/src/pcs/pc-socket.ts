import type { DefaultEventsMap, Socket } from 'socket.io';
import type { StoredPc } from './pc.repository';

/** A conexão de um PC. `pc` só existe depois que o token dele foi conferido. */
export type PcSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  { pc: StoredPc }
>;
