import { PC_LINK_POLL_MS } from '@tapdeck/shared';

export const CLOUD_DELAYS = Symbol('CLOUD_DELAYS');

/** Esperas da conversa com a nuvem. Os testes usam outras, curtas. */
export const DEFAULT_DELAYS = {
  /** Entre perguntas sobre a aprovação do código. */
  pollMs: PC_LINK_POLL_MS,
  /** Depois de uma falha. */
  retryMs: 10_000,
  /** Quando a nuvem encerra a conexão. */
  reconnectMs: 1_000,
  /** Junta os toques seguidos em um envio só. */
  activityMs: 2_000,
  /** Confere se o endereço do PC na rede mudou. */
  addressMs: 15_000,
};
export type CloudDelays = typeof DEFAULT_DELAYS;
